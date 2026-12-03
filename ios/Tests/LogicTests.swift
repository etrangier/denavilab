import XCTest
import AVFoundation
@testable import DenaviGrabadora

final class LogicTests: XCTestCase {
    func testRingBufferKeepsLatest() {
        var r = RingBuffer(capacity: 4)
        r.write([1, 2, 3]); r.write([4, 5, 6])
        XCTAssertEqual(r.last(4), [3, 4, 5, 6])
        XCTAssertEqual(r.last(2), [5, 6])
        XCTAssertEqual(r.last(99).count, 4)
    }

    func testWavRoundTrip() {
        let x: [Float] = [0, 0.5, -0.5, 1, -1]
        let d = WavIO.encode(x, sampleRate: 46_875)
        XCTAssertEqual(d.count, 44 + 10)
        let back = WavIO.decode(d)!
        XCTAssertEqual(back.sampleRate, 46_875)
        for (a, b) in zip(x, back.samples) { XCTAssertEqual(a, b, accuracy: 0.001) }
    }

    func testResampleLength() {
        let x = [Float](repeating: 0.1, count: 48_000)
        XCTAssertEqual(WavIO.resample(x, from: 48_000, to: 46_875).count, 46_875)
    }

    func testZeroCrossSnap() {
        let x: [Float] = [0.5, 0.4, 0.2, -0.1, -0.3, -0.2, 0.1]
        XCTAssertEqual(Editing.nearestZeroCross(x, to: 4), 5)  // el cruce 5→6 está a 1; el 2→3 a 2
    }

    func testFadeEndpoints() {
        let y = Editing.fade([Float](repeating: 1, count: 10), inSamples: 5, outSamples: 5)
        XCTAssertEqual(y.first, 0); XCTAssertEqual(y.last, 0)
    }

    func testNormalizePeak() {
        let y = Editing.normalize([0.1, -0.2])
        XCTAssertEqual(y.map(abs).max()!, 0.891, accuracy: 0.001)
    }

    func testTapTempo() {
        var t: [TimeInterval] = []
        _ = TapTempo.register(&t, at: 0)
        _ = TapTempo.register(&t, at: 0.5)
        XCTAssertEqual(TapTempo.register(&t, at: 1.0)!, 120, accuracy: 0.01)
        XCTAssertNil(TapTempo.register(&t, at: 10)) // reinicia tras pausa
    }

    @MainActor func testLibraryAddSearchDelete() {
        let dir = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        let lib = LibraryStore(directory: dir)
        let s = lib.add(name: "Bombo", audio: [0, 0.5, 0], sampleRate: 48_000)!
        var t = s; t.tags = ["kick"]; lib.update(t)
        lib.query = "kick"; XCTAssertEqual(lib.filtered.count, 1)
        lib.query = "xyz"; XCTAssertEqual(lib.filtered.count, 0)
        lib.delete(s); XCTAssertTrue(lib.samples.isEmpty)
    }

    func testExportFileName() {
        var s = Sample(name: "Mi bombo!", sampleRate: 48_000); s.slot = 7
        XCTAssertEqual(Exporter.fileName(for: s, ko: true), "007_Mi_bombo_.wav")        // formato K.O. II (en pausa)
        XCTAssertEqual(Exporter.fileName(for: s, ko: false), "Mi_bombo.wav")            // compartir: sin prefijo de slot ni símbolos sueltos
        XCTAssertEqual(Exporter.fileName(for: Sample(name: "Pájaros del río", sampleRate: 48_000), ko: false), "Pajaros_del_rio.wav")
        XCTAssertEqual(Exporter.fileName(for: Sample(name: "¡¡", sampleRate: 48_000), ko: false), "sonido.wav")
        XCTAssertFalse(Features.koExport)                                              // el botón y el formato del K.O. II no se ven
    }

    func testShareExportIsARealWavAtItsOwnRate() throws {
        let s = Sample(name: "Pájaros del río", sampleRate: 44_100)
        let x = (0..<44_100).map { Float(0.3 * sin(Double($0) * 0.05)) }
        let url = try Exporter.export(s, audio: x)
        XCTAssertEqual(url.lastPathComponent, "Pajaros_del_rio.wav")
        let d = try Data(contentsOf: url)
        XCTAssertEqual(String(decoding: d.prefix(4), as: UTF8.self), "RIFF")
        XCTAssertEqual(String(decoding: d[8..<12], as: UTF8.self), "WAVE")
        let rate = d[24..<28].enumerated().reduce(0) { $0 | Int($1.element) << (8 * $1.offset) }
        XCTAssertEqual(rate, 44_100)                                                    // su frecuencia original, no 46 875 Hz
        XCTAssertGreaterThanOrEqual(d.count, 44 + 44_100 * 2)                           // mono, 16 bit: 2 bytes por muestra
        XCTAssertEqual((d.count - 44) % 2, 0)
        // elegir otra frecuencia
        let u2 = try Exporter.export(s, audio: x, targetRate: 48_000)
        let d2 = try Data(contentsOf: u2)
        XCTAssertEqual(d2[24..<28].enumerated().reduce(0) { $0 | Int($1.element) << (8 * $1.offset) }, 48_000)
    }

    func testTrimSilence() {
        let x = [Float](repeating: 0, count: 100) + [0.5, -0.4, 0.3] + [Float](repeating: 0, count: 100)
        XCTAssertEqual(Editing.trimSilence(x, thresholdDB: -48), [0.5, -0.4, 0.3])
        XCTAssertEqual(Editing.trimSilence([0, 0, 0]).count, 3)   // todo silencio: no toca nada
    }

    func testTransientsFindsBursts() {
        let rate = 44_100
        var x = [Float](repeating: 0, count: rate)
        let starts = [4_410, 17_640, 30_870]
        for s in starts { for j in 0..<2_000 { x[s + j] = 0.8 * Float(sin(2 * .pi * 220 * Double(j) / Double(rate))) * (1 - Float(j) / 2_000) } }
        let found = Editing.transients(x, sensitivity: 0.5, minGapSamples: rate / 10)
        XCTAssertEqual(found.count, 3)
        for (f, s) in zip(found, starts) { XCTAssertLessThan(abs(f - s), 1_500) }
    }

    func testEvenSlices() {
        let x = [Float](repeating: 0.1, count: 8_000)
        let r = Editing.slices(starts: Editing.evenSlices(x, count: 8), total: x.count)
        XCTAssertEqual(r.count, 8)
        XCTAssertEqual(r.first?.lowerBound, 0); XCTAssertEqual(r.last?.upperBound, 8_000)
    }

    func testQuickSaveProcess() {
        var s = QuickSave.Settings(); s.trim = true; s.fades = true; s.normalize = false
        // 1 s de silencio, 1 s de sonido, 1 s de silencio: debe quedar más o menos el sonido
        let x = [Float](repeating: 0, count: 48_000) + [Float](repeating: 0.5, count: 48_000) + [Float](repeating: 0, count: 48_000)
        let y = QuickSave.process(x, rate: 48_000, s)
        XCTAssertLessThan(y.count, x.count)
        XCTAssertEqual(y.first, 0); XCTAssertEqual(y.last, 0)
        XCTAssertEqual(QuickSave.autoName(count: 13), "grabacion_014")
    }

    func testFolderMapperBestMappedLabel() {
        let s = FolderMapper.suggest(from: [Score(label: "ocean", confidence: 0.82), Score(label: "music", confidence: 0.2)])
        XCTAssertEqual(s?.folder, "Naturaleza"); XCTAssertEqual(s?.sub, "Mar y agua")
        XCTAssertEqual(s?.title, "Naturaleza › Mar y agua")
        XCTAssertEqual(FolderMapper.suggest(from: [Score(label: "Speech", confidence: 0.9)])?.folder, "Voz")
        XCTAssertEqual(FolderMapper.suggest(from: [Score(label: "rain", confidence: 0.4), Score(label: "wind", confidence: 0.7)])?.sub, "Viento")
    }

    func testFolderMapperIgnoresLowConfidenceAndUnknown() {
        XCTAssertNil(FolderMapper.suggest(from: [Score(label: "ocean", confidence: 0.1)]))
        XCTAssertNil(FolderMapper.suggest(from: [Score(label: "zzz_unknown", confidence: 0.9)]))
        XCTAssertNil(FolderMapper.suggest(from: []))
    }

    func testFolderMapperTargetsExist() {
        let labels = ["humming", "singing", "speech", "applause", "wind", "rain", "ocean", "dog", "forest", "fire",
                      "car", "engine", "door", "electronic", "hip_hop", "soul", "ambient", "guitar"]
        for l in labels {
            guard let s = FolderMapper.suggest(from: [Score(label: l, confidence: 0.9)]) else { return XCTFail("sin regla para \(l)") }
            let info = LibraryStore.folderInfo.first { $0.name == s.folder }
            XCTAssertNotNil(info, "carpeta inexistente: \(s.folder)")
            if let sub = s.sub { XCTAssertTrue(info?.subs.contains(sub) == true, "subcarpeta inexistente: \(sub)") }
        }
    }

    func testMetronomeBar() {
        let x = Metronome.barSamples(bpm: 120, beats: 4, sampleRate: 44_100)
        XCTAssertEqual(x.count, 4 * 22_050)                                   // 4 tiempos de 0,5 s
        let peak = { (r: Range<Int>) in x[r].map(abs).max() ?? 0 }
        XCTAssertGreaterThan(peak(0..<882), peak(22_050..<(22_050 + 882)))     // acento en el tiempo 1
        XCTAssertEqual(x[10_000], 0)                                           // silencio entre clics
    }

    func testRecordingLengthByBars() {
        XCTAssertEqual(Metronome.samples(bars: 2, beats: 4, bpm: 120, rate: 48_000), 192_000)  // 8 tiempos × 0,5 s
        XCTAssertNil(Metronome.samples(bars: 0, beats: 4, bpm: 120, rate: 48_000))
    }

    @MainActor func testReplaceAudioWorksAfterRename() {
        let dir = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        let lib = LibraryStore(directory: dir)
        let s = lib.add(name: "Original", audio: [Float](repeating: 0.1, count: 1_000), sampleRate: 48_000)!
        var edited = s; edited.name = "Renombrada"; edited.effects.reverbMix = 30   // el editor guarda una copia distinta
        lib.replaceAudio(edited, with: [Float](repeating: 0.1, count: 400))
        XCTAssertEqual(lib.audio(for: s).count, 400)
    }

    private func clickTrack(bpm: Double, seconds: Double, rate: Int = 44_100) -> [Float] {
        var x = [Float](repeating: 0, count: Int(seconds * Double(rate)))
        let period = 60 / bpm
        var t = 0.1
        while t < seconds - 0.1 {
            let s = Int(t * Double(rate))
            for j in 0..<2_000 where s + j < x.count { x[s + j] = 0.8 * Float(sin(2 * .pi * 220 * Double(j) / Double(rate))) * (1 - Float(j) / 2_000) }
            t += period
        }
        return x
    }

    func testEstimateBPM() {
        for target in [100.0, 120.0] {
            let r = Editing.estimateBPM(clickTrack(bpm: target, seconds: 10), rate: 44_100)
            XCTAssertNotNil(r)
            XCTAssertEqual(r?.bpm ?? 0, target, accuracy: 3)
        }
        XCTAssertNil(Editing.estimateBPM([Float](repeating: 0, count: 100_000), rate: 44_100))   // silencio
        XCTAssertNil(Editing.estimateBPM([Float](repeating: 0.1, count: 1_000), rate: 44_100))   // demasiado corto
    }

    func testSnapToGrid() {
        XCTAssertEqual(Editing.snapToGrid([0, 1_020, 2_450, 2_500], step: 1_000), [0, 1_000, 2_000, 3_000])
        XCTAssertEqual(Editing.snapToGrid([10, 20], step: 1_000), [0])                              // sin repetidos
    }

    func testCompressorReducesDynamicRange() {
        let rate = 44_100
        let quiet = [Float](repeating: 0.05, count: rate / 2), loud = [Float](repeating: 0.8, count: rate / 2)
        let y = Dynamics.compress(quiet + loud, rate: rate, mode: 2)
        let before = 0.8 / 0.05
        let after = Double(y[rate / 2 + rate / 4 ..< y.count].map(abs).max()!) / Double(y[rate / 4 ..< rate / 2].map(abs).max()!)
        XCTAssertLessThan(after, before / 2)
    }

    func testGritStylesAreSafeAndDeterministic() {
        let x = (0..<20_000).map { Float(sin(2 * .pi * 440 * Double($0) / 44_100)) * 0.7 }
        for style in GritStyle.allCases {
            let a = Grit.apply(x, rate: 44_100, style: style, amount: 0.6), b = Grit.apply(x, rate: 44_100, style: style, amount: 0.6)
            XCTAssertEqual(a, b, "\(style) no es determinista")
            XCTAssertEqual(a.count, x.count)
            XCTAssertTrue(a.allSatisfy { $0.isFinite && abs($0) <= 1 }, "\(style) fuera de rango")
            if style == .ninguno { XCTAssertEqual(a, x) } else { XCTAssertNotEqual(a, x, "\(style) no cambia nada") }
        }
    }

    func testEffectParamsDecodeOldLibrary() throws {
        let old = #"{"eqLowGain":0,"eqHighGain":2,"lowpassHz":20000,"reverbMix":0,"pitchCents":0,"compress":true}"#
        let p = try JSONDecoder().decode(EffectParams.self, from: Data(old.utf8))
        XCTAssertTrue(p.compress); XCTAssertEqual(p.eqHighGain, 2)
        XCTAssertEqual(p.grit, .ninguno); XCTAssertEqual(p.compressMode, 1)
        XCTAssertTrue(EffectParams().isNeutral)
        var q = EffectParams(); q.grit = .lofi; XCTAssertFalse(q.isNeutral)
    }

    func testZoomWindow() {
        XCTAssertEqual(Editing.window(count: 1_000, width: 250, center: 500), 375..<625)
        XCTAssertEqual(Editing.window(count: 1_000, width: 250, center: 10), 0..<250)          // pegada al principio
        XCTAssertEqual(Editing.window(count: 1_000, width: 250, center: 990), 750..<1_000)      // pegada al final
        XCTAssertEqual(Editing.window(count: 1_000, width: 5_000, center: 500), 0..<1_000)      // nunca más que el audio
        XCTAssertEqual(Editing.window(count: 100, width: 0, center: 50).count, 2)               // mínimo 2 muestras
        XCTAssertTrue(Editing.window(count: 0, width: 10, center: 0).isEmpty)
    }

    func testSnapMarker() {
        let x: [Float] = [0.5, 0.4, 0.2, -0.1, -0.3, -0.2, 0.1]
        XCTAssertEqual(Editing.snapMarker(x, to: 4, zeroCross: false), 4)
        XCTAssertEqual(Editing.snapMarker(x, to: 4, zeroCross: true), 5)
        XCTAssertEqual(Editing.snapMarker(x, to: 99, zeroCross: false), 6)    // dentro del audio
        XCTAssertEqual(Editing.snapMarker(x, to: -5, zeroCross: false), 0)
    }

    func testManualHasAllTermsOnce() {
        let terms = ManualContent.all.flatMap { $0.entries.map(\.term) }
        XCTAssertEqual(ManualContent.all.count, 3)
        XCTAssertEqual(terms.count, 27)
        XCTAssertEqual(Set(terms).count, terms.count)
        XCTAssertTrue(ManualContent.all.flatMap(\.entries).allSatisfy { !$0.term.isEmpty && !$0.text.isEmpty })
    }

    func testQuietTakeIsNotEmptiedByTrimming() {
        // Ambiente de exterior muy bajo (≈ −54 dB) con un pico aislado: el umbral fijo de −48 dB lo dejaba en unas pocas muestras.
        var x = (0..<144_000).map { i in 0.002 * Float(sin(Double(i) * 0.37)) }
        x[70_000] = 0.01
        var s = QuickSave.Settings(); s.trim = true; s.fades = false; s.normalize = false; s.thresholdDB = -48
        let y = QuickSave.process(x, rate: 48_000, s)
        XCTAssertGreaterThan(y.count, x.count * 9 / 10)
    }

    func testTrimNeverLeavesLessThanTenthOfASecond() {
        var x = [Float](repeating: 0, count: 48_000)
        x[24_000] = 0.5                                     // un solo clic en un segundo de silencio
        var s = QuickSave.Settings(); s.trim = true; s.fades = false; s.normalize = false
        XCTAssertEqual(QuickSave.process(x, rate: 48_000, s).count, x.count)
    }

    func testQuietTakeIsNormalizedWhenLevelingIsOff() {
        let x = [Float](repeating: 0.004, count: 48_000)    // ≈ −48 dB
        var s = QuickSave.Settings(); s.level = false
        XCTAssertGreaterThan(QuickSave.process(x, rate: 48_000, s).map(abs).max() ?? 0, 0.5)
    }

    func testQuietTakeIsLeveledByDefault() {
        let x = [Float](repeating: 0.004, count: 48_000)    // ≈ −48 dB: sube hasta el nivel objetivo, sin pasar del techo
        let y = QuickSave.process(x, rate: 48_000, QuickSave.Settings())
        XCTAssertGreaterThan(y.map(abs).max() ?? 0, 0.02)
        XCTAssertLessThanOrEqual(y.map(abs).max() ?? 0, Float(pow(10, Level.ceilingDB / 20)) + 1e-3)
    }

    @MainActor func testAppOpensOnHome() {
        let s = AppState()
        XCTAssertEqual(s.tab, .inicio)
        let sample = Sample(name: "x", sampleRate: 48_000)
        s.open(sample)
        XCTAssertEqual(s.tab, .editar); XCTAssertEqual(s.selectedID, sample.id)
    }

    func testRenameNames() {
        XCTAssertEqual(LibraryStore.names(base: "Bombo", count: 1), ["Bombo"])
        XCTAssertEqual(LibraryStore.names(base: "Bombo", count: 3), ["Bombo 01", "Bombo 02", "Bombo 03"])
        XCTAssertEqual(LibraryStore.names(base: "x", count: 100).last, "x 100")        // ancho según la cantidad
        XCTAssertTrue(LibraryStore.names(base: "x", count: 0).isEmpty)
    }

    @MainActor func testBatchRenameMoveDelete() {
        let dir = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        let lib = LibraryStore(directory: dir)
        let a = lib.add(name: "a", audio: [0, 0.1, 0], sampleRate: 48_000)!
        let b = lib.add(name: "b", audio: [0, 0.1, 0], sampleRate: 48_000)!
        let c = lib.add(name: "c", audio: [0, 0.1, 0], sampleRate: 48_000)!

        lib.rename(ids: [a.id, b.id], to: "Kick")                                   // varias: numeradas, la más antigua primero
        XCTAssertEqual(lib.samples.first { $0.id == a.id }?.name, "Kick 01")
        XCTAssertEqual(lib.samples.first { $0.id == b.id }?.name, "Kick 02")
        XCTAssertEqual(lib.samples.first { $0.id == c.id }?.name, "c")
        lib.rename(ids: [c.id], to: "  Solo  ")                                      // una: tal cual, sin espacios sobrantes
        XCTAssertEqual(lib.samples.first { $0.id == c.id }?.name, "Solo")
        lib.rename(ids: [c.id], to: "   ")                                           // vacío: no cambia
        XCTAssertEqual(lib.samples.first { $0.id == c.id }?.name, "Solo")

        lib.move(ids: [a.id, c.id], folder: "Voz", sub: "Habla")
        XCTAssertEqual(lib.samples(in: "Voz").count, 2)
        XCTAssertEqual(lib.samples.first { $0.id == a.id }?.subfolder, "Habla")

        let reloaded = LibraryStore(directory: dir)                                  // todo se guardó en disco
        XCTAssertEqual(reloaded.samples.first { $0.id == b.id }?.name, "Kick 02")

        lib.delete(ids: [a.id, b.id])
        XCTAssertEqual(lib.samples.map(\.id), [c.id])
        XCTAssertFalse(FileManager.default.fileExists(atPath: lib.url(a).path))
    }

    func testChopPieceNamesKeepOriginalNumber() {
        XCTAssertEqual([0, 2].map { Editing.pieceName($0, base: "toma") }, ["corte01_toma", "corte03_toma"])   // el 1 y el 3, sin renumerar
        XCTAssertEqual(Editing.pieceName(11, base: "x"), "corte12_x")
    }

    func testHighlightRangesOnlyForSelectedPieces() {
        let ranges: [Range<Int>] = [0..<100, 100..<250, 250..<400, 400..<1_000]
        let h = Editing.highlightRanges(ranges, total: 1_000, selected: [3, 0])
        XCTAssertEqual(h.count, 2)
        XCTAssertEqual(h[0], 0...0.1); XCTAssertEqual(h[1], 0.4...1.0)                 // ordenados, sólo los elegidos
        XCTAssertTrue(Editing.highlightRanges(ranges, total: 1_000, selected: []).isEmpty)
        XCTAssertEqual(Editing.highlightRanges(ranges, total: 1_000, selected: [9]).count, 0)   // índice que ya no existe
        XCTAssertTrue(Editing.highlightRanges(ranges, total: 0, selected: [0]).isEmpty)
    }

    func testSelectionPreviewPlan() {
        let ranges: [Range<Int>] = [0..<100, 100..<250, 250..<400]
        let seg = Editing.previewSegments(ranges, selected: [2, 0], rate: 1_000, gap: 0.1)
        XCTAssertEqual(seg.map(\.index), [0, 2])                                   // en su orden original, no en el de elección
        XCTAssertEqual(seg.map(\.start), [0, 200]); XCTAssertEqual(seg.map(\.end), [100, 350])   // con un hueco entre ellos
        let x = [Float](repeating: 0.5, count: 400)
        let a = Editing.previewAudio(x, ranges: ranges, selected: [2, 0], rate: 1_000, gap: 0.1)
        XCTAssertEqual(a.count, 350)                                                // sin hueco al final
        XCTAssertEqual(a[150], 0); XCTAssertEqual(a[199], 0)                        // el hueco es silencio
        XCTAssertEqual(a[50], 0.5); XCTAssertEqual(a[275], 0.5)                     // cada corte en su sitio
        XCTAssertEqual(a[0], 0); XCTAssertEqual(a[349], 0)                          // fundido en los extremos
        XCTAssertTrue(Editing.previewAudio(x, ranges: ranges, selected: [], rate: 1_000).isEmpty)
        XCTAssertTrue(Editing.previewSegments(ranges, selected: [9], rate: 1_000).isEmpty)       // índice que ya no existe
    }

    // MARK: limpieza de ruido

    private func noisyTake(rate: Int = 48000, seconds: Int = 5) -> [Float] {
        var seed: UInt32 = 3
        func rnd() -> Float { seed = seed &* 1664525 &+ 1013904223; return Float(seed) / 4294967296 - 0.5 }
        return (0..<(rate * seconds)).map { i in
            let t = Double(i) / Double(rate)
            let tone: Float = (t > 2 && t < 3) ? Float(0.4 * sin(2 * Double.pi * 880 * t)) : 0
            return 0.04 * rnd() + Float(0.03 * sin(2 * Double.pi * 60 * t)) + tone
        }
    }

    private func rmsDB(_ x: [Float], _ a: Double, _ b: Double, rate: Int = 48000) -> Float {
        let lo = Int((a * Double(rate)).rounded()), hi = Int((b * Double(rate)).rounded())
        var e: Float = 0
        for i in lo..<hi { e += x[i] * x[i] }
        return 20 * log10((e / Float(hi - lo)).squareRoot())
    }

    func testNoiseGateAndHighpass() {
        let x = noisyTake()
        let soft = NoiseReduction.clean(x, rate: 48000, level: .soft), strong = NoiseReduction.clean(x, rate: 48000, level: .strong)
        XCTAssertLessThan(rmsDB(soft, 3.5, 4.5), rmsDB(x, 3.5, 4.5) - 6)
        XCTAssertLessThan(rmsDB(strong, 3.5, 4.5), rmsDB(soft, 3.5, 4.5))
        XCTAssertEqual(rmsDB(strong, 2.2, 2.8), rmsDB(x, 2.2, 2.8), accuracy: 1)      // el sonido real queda igual
        XCTAssertEqual(NoiseReduction.clean(x, rate: 48000, level: .off), x)
        XCTAssertEqual(NoiseReduction.clean(x, rate: 48000, level: .strong).count, x.count)
    }

    func testSpectralDenoise() {
        var seed: UInt32 = 7
        func rnd() -> Float { seed = seed &* 1664525 &+ 1013904223; return Float(seed) / 4294967296 - 0.5 }
        let x: [Float] = (0..<240000).map { i in
            let t = Double(i) / 48000
            return 0.05 * rnd() + ((t > 2 && t < 3) ? Float(0.4 * sin(2 * Double.pi * 880 * t)) : 0)
        }
        guard let w = NoiseReduction.quietestWindow(x, rate: 48000) else { return XCTFail("debería haber una parte tranquila") }
        let y = NoiseReduction.denoise(x, noise: Array(x[w]))
        XCTAssertEqual(y.count, x.count)
        XCTAssertLessThan(rmsDB(y, 3.5, 4.5), rmsDB(x, 3.5, 4.5) - 8)
        XCTAssertEqual(rmsDB(y, 2.2, 2.8), rmsDB(x, 2.2, 2.8), accuracy: 1)
        // una señal pareja no tiene parte tranquila, y con ruido nulo la resta no cambia nada
        let flat: [Float] = (0..<144000).map { 0.3 * Float(sin(Double($0) * 0.1)) }
        XCTAssertNil(NoiseReduction.quietestWindow(flat, rate: 48000))
        let same = NoiseReduction.denoise(flat, noise: [Float](repeating: 0, count: 48000))
        XCTAssertEqual(zip(same, flat).map { abs($0 - $1) }.max() ?? 1, 0, accuracy: 1e-5)
    }

    func testQuickSaveDenoiseTrimsNoise() {
        let x = noisyTake()
        var s = QuickSave.Settings(); s.normalize = false; s.fades = false
        let plain = QuickSave.process(x, rate: 48000, s)
        s.denoise = .strong
        let clean = QuickSave.process(x, rate: 48000, s)
        XCTAssertLessThan(clean.count, plain.count / 2)
        XCTAssertGreaterThan(clean.count, 43200)
    }

    // MARK: armonizar y unir

    private func hit(_ amp: Float, rate: Int = 48000) -> [Float] {
        (0..<(rate / 4)).map { amp * Float(sin(Double($0) * 0.2) * exp(-Double($0) / 4000)) }
    }

    func testHarmonizeCentersAndSoftensEdges() {
        let rate = 48000
        let a: [Float] = (0..<(rate / 2)).map { 0.5 * Float(sin(2 * Double.pi * 300 * Double($0) / Double(rate))) + 0.1 }
        let h = Harmonize.harmonize(a, rate: rate)
        XCTAssertEqual(h.count, a.count)
        XCTAssertLessThan(abs(h[0]), 1e-3)
        XCTAssertLessThan(abs(h[h.count - 1]), 1e-3)
        XCTAssertLessThan(abs(h.reduce(0, +) / Float(h.count)), 1e-3)
        XCTAssertGreaterThan(Double(Harmonize.endFadeSamples(Harmonize.removeDC(a), rate: rate)) / Double(rate) * 1000, 20)   // cortada en pleno sonido
        let tail: [Float] = (0..<(rate / 2)).map { 0.5 * Float(sin(Double($0) * 0.04) * exp(-Double($0) / 3000)) }
        XCTAssertLessThan(Double(Harmonize.endFadeSamples(tail, rate: rate)) / Double(rate) * 1000, 5)                     // ya acaba suave
    }

    func testJoinMatchesLevelAndHasNoJumps() {
        let rate = 48000
        let soft: [Float] = (0..<(rate / 4)).map { 0.3 * Float(sin(Double($0) * 0.05)) * min(1, Float($0) / 3000) }
        let j = Harmonize.join([hit(0.8), hit(0.2), soft], rate: rate)
        XCTAssertGreaterThan(j.count, 36000 - 1500); XCTAssertLessThanOrEqual(j.count, 36000)
        XCTAssertLessThan(j.map(abs).max() ?? 1, 0.99)
        var jump: Float = 0
        for i in 1..<j.count { jump = max(jump, abs(j[i] - j[i - 1])) }
        XCTAssertLessThan(jump, 0.2)
        XCTAssertEqual(Harmonize.join([hit(0.8), hit(0.2)], rate: rate, match: false).count, 24000)
        XCTAssertGreaterThan(j[12000..<12400].map(abs).max() ?? 0, 0.1)                       // el golpe que entra conserva su ataque
        XCTAssertTrue(Harmonize.join([], rate: rate).isEmpty)
        XCTAssertEqual(Harmonize.join([hit(0.5)], rate: rate).count, 12000)
        XCTAssertGreaterThan(20 * log10(Harmonize.activeRMS(hit(0.8), rate: rate)) - 20 * log10(Harmonize.activeRMS(hit(0.2), rate: rate)), 10)
    }

    // MARK: acordes, compases y loop

    /// Am F C G en 4/4 a 100 BPM, 10 compases, con 0,37 s de silencio previo y un bombo en cada tiempo (más fuerte en el 1).
    /// `hatBars`: compases con otro groove (hi-hat en semicorcheas y sin bombo).
    private func progression(sequence: [Int]? = nil, bars: Int = 10, hatBars: Range<Int> = 0..<0) -> (x: [Float], rate: Int) {
        let rate = 48000, T = Double(rate) * 60 / 100, off = Int(Double(rate) * 0.37)
        let n = Int(T * 4 * Double(bars)) + off
        let chords: [[Double]] = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62], [51, 55, 58]]       // Am F C G Eb
        var x = [Float](repeating: 0, count: n)
        for b in 0..<bars {
            for i in 0..<Int(4 * T) {
                let t = off + b * Int(4 * T) + i
                if t >= n { break }
                var s = 0.0
                for m in chords[sequence?[b] ?? b % 4] {
                    let w = 2 * Double.pi * 440 * pow(2, (m - 69) / 12) * Double(i) / Double(rate)
                    s += 0.12 * sin(w) + 0.05 * sin(2 * w)
                }
                x[t] += Float(s)
            }
        }
        var seed: UInt32 = 5
        func rnd() -> Double { seed = seed &* 1664525 &+ 1013904223; return Double(seed) / 4294967296.0 - 0.5 }
        for j in 0..<(bars * 4) {
            let t0 = Int((Double(off) + Double(j) * T).rounded())
            if hatBars.contains(j / 4) {
                for q in 0..<4 {
                    let t1 = Int((Double(t0) + Double(q) * T / 4).rounded())
                    for i in 0..<900 where t1 + i < n { x[t1 + i] += Float(0.35 * rnd() * exp(-Double(i) / 200)) }
                }
            } else {
                for i in 0..<3000 where t0 + i < n {
                    x[t0 + i] += Float((j % 4 == 0 ? 0.9 : 0.5) * sin(2 * Double.pi * 60 * Double(i) / Double(rate)) * exp(-Double(i) / 600))
                }
            }
        }
        return (x, rate)
    }

    func testChordMatching() {
        XCTAssertEqual(Harmony.matchChord([1, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0])?.name, "C")
        XCTAssertEqual(Harmony.matchChord([1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0])?.name, "Cm")
        XCTAssertNil(Harmony.matchChord([Double](repeating: 0, count: 12)))
    }

    func testBarsChordsAndLoop() throws {
        let (x, rate) = progression()
        let a = try XCTUnwrap(Harmony.analyze(x, rate: rate, bpm: 100))
        XCTAssertEqual(a.bpm, 100, accuracy: 0.5)
        XCTAssertEqual(a.first / Double(rate), 0.37, accuracy: 0.02)
        XCTAssertEqual(a.downbeat, 0)
        XCTAssertEqual(a.bars.count, 10)
        XCTAssertEqual(a.bars.prefix(8).map(\.label), ["Am", "F", "C", "G", "Am", "F", "C", "G"])
        let lp = try XCTUnwrap(a.loop)
        XCTAssertEqual(lp.bars, 4)
        XCTAssertEqual(Set(lp.chords), Set(["Am", "F", "C", "G"]))
        XCTAssertEqual(Harmony.makeLoop(x, start: lp.start, end: lp.end, rate: rate).count, lp.end - lp.start)
        // mover el 1 un tiempo cambia los compases
        XCTAssertNotEqual(Harmony.layout(a, downbeat: a.downbeat + 1).bars.prefix(3).map(\.label), Array(a.bars.prefix(3).map(\.label)))
        // sin pulso claro (un tono fijo) o con una toma muy corta, no hay análisis
        let flat: [Float] = (0..<(rate * 6)).map { 0.3 * Float(sin(Double($0) * 0.05)) }
        XCTAssertNil(Harmony.analyze(flat, rate: rate))
        XCTAssertNil(Harmony.analyze(Array(x.prefix(rate * 2)), rate: rate, bpm: 100))
    }

    func testLoopByBarsAlternativesAndFixedBpm() throws {
        let (x, rate) = progression()
        let a = try XCTUnwrap(Harmony.analyze(x, rate: rate, bpm: 100))
        func lay(_ n: Int) -> Harmony.Analysis { Harmony.layout(a, downbeat: a.downbeat, want: n) }
        XCTAssertEqual([2, 4, 8, 16].map { lay($0).loop?.bars }, [2, 4, 8, 4])      // 16 no cabe en 10 compases
        let l4 = lay(4), l2 = lay(2)
        XCTAssertGreaterThanOrEqual(l4.loops.count, 1)
        for (i, p) in l2.loops.enumerated() { for q in l2.loops.dropFirst(i + 1) { XCTAssertGreaterThanOrEqual(abs(p.bar - q.bar), 2) } }
        XCTAssertEqual(l4.loops.map(\.score), l4.loops.map(\.score).sorted(by: >))
        let lp = try XCTUnwrap(l4.loop)
        // BPM fijo: dura justo compases × 4 × 60 / BPM
        XCTAssertEqual(Harmony.makeLoop(x, start: lp.start, end: lp.end, rate: rate, fix: (100, 4)).count, 460800)
        XCTAssertEqual(Harmony.makeLoop(x, start: lp.start, end: lp.end, rate: rate, fix: (98, 4)).count, Harmony.loopLength(rate: rate, bpm: 98, bars: 4))
        // 60 BPM exigiría estirar un 67 %: se deja sin fijar
        XCTAssertEqual(Harmony.makeLoop(x, start: lp.start, end: lp.end, rate: rate, fix: (60, 4)).count, lp.end - lp.start)
        XCTAssertEqual([Harmony.fixedBpm(99.6), Harmony.fixedBpm(100.4), Harmony.fixedBpm(0.2)], [100, 100, 1])
        XCTAssertEqual(Harmony.stretchPct(1000, 1010), 1, accuracy: 1e-9)
        let ramp = (0..<1000).map { Float($0) / 1000 }, r2 = Harmony.fitLength(ramp, 1500)
        XCTAssertEqual(r2.count, 1500); XCTAssertEqual(r2[0], 0); XCTAssertEqual(r2[750], 0.5, accuracy: 0.01)
        XCTAssertEqual(Harmony.fitLength(ramp, 1000)[500], 0.5, accuracy: 1e-6)
    }

    func testCombinedLoopSkipsTheWrongBar() throws {
        // Am F Eb G Am F C G Am F C G: el tercer compás es un acorde «equivocado»; el C bueno está en el compás 7
        let (x, rate) = progression(sequence: [0, 1, 4, 3, 0, 1, 2, 3, 0, 1, 2, 3], bars: 12)
        let a = try XCTUnwrap(Harmony.analyze(x, rate: rate, bpm: 100))
        XCTAssertEqual(Array(a.bars.prefix(4).map(\.label)), ["Am", "F", "D#", "G"])
        let l = Harmony.layout(a, downbeat: a.downbeat, want: 4)
        let c = try XCTUnwrap(l.combos.first)
        XCTAssertEqual(c.chords, ["Am", "F", "C", "G"])
        XCTAssertFalse(c.picks.contains(2))                                              // se salta el compás equivocado
        XCTAssertGreaterThan(c.picks[3] - c.picks[0], 3)                                 // no es un tramo seguido
        XCTAssertEqual(Set(l.combos.map(\.key)).count, l.combos.count)                  // progresiones distintas
        XCTAssertFalse(l.combos.contains { $0.picks.last! - $0.picks.first! == $0.picks.count - 1 })
        let fixed = Harmony.makeCombo(x, ranges: c.ranges, rate: rate, fix: (100, 4))
        XCTAssertEqual(fixed.count, Harmony.loopLength(rate: rate, bpm: 100, bars: 4))
        let free = Harmony.makeCombo(x, ranges: c.ranges, rate: rate)
        XCTAssertLessThanOrEqual(free.count, c.len); XCTAssertGreaterThan(free.count, c.len - 12 * 48 * 4)
        XCTAssertLessThan(fixed.prefix(40).map { abs($0) }.max() ?? 1, 0.05)               // entra suave
        XCTAssertTrue(Harmony.suggestCombos(a, Array(a.bars.prefix(2)), want: 4, count: 3).isEmpty)
        XCTAssertTrue(Harmony.layout(a, downbeat: a.downbeat, want: 2).combos.allSatisfy { $0.bars == 2 })
    }

    func testHistoryIsCappedAndKeepsTheOriginal() {
        var undo: [[Float]] = (0..<30).map { [Float($0)] }, labels = (0..<30).map { "c\($0)" }
        Editing.trimHistory(&undo, &labels)
        XCTAssertEqual(undo.count, Editing.historyMaxSteps); XCTAssertEqual(labels.count, Editing.historyMaxSteps)
        XCTAssertEqual(undo.first, [0]); XCTAssertEqual(undo.last, [29]); XCTAssertEqual(labels.last, "c29")
        var few: [[Float]] = [[1], [2]], fewL = ["a", "b"]
        Editing.trimHistory(&few, &fewL)
        XCTAssertEqual(few.count, 2)
    }

    func testComboCostPrefersSameGrooveAndBalance() throws {
        let (x, rate) = progression(sequence: [0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3], bars: 12, hatBars: 4..<8)
        let a = try XCTUnwrap(Harmony.analyze(x, rate: rate, bpm: 100))
        let l = Harmony.layout(a, downbeat: a.downbeat, want: 4)
        func sc(_ p: [Int]) -> Double { Harmony.scoreCombo(a, l.bars, picks: p) }
        XCTAssertGreaterThan(sc([0, 1, 2, 3]), sc([0, 5, 2, 3]) + 0.05)          // un F con otro ritmo puntúa peor que el F con bombo
        XCTAssertGreaterThan(sc([0, 1, 2, 3]), sc([0, 1, 6, 3]) + 0.05)
        XCTAssertEqual(l.bars[0].bal.count, 3); XCTAssertEqual(l.bars[0].rhy.count, 16)
        XCTAssertGreaterThan(abs(l.bars[1].bal[0] - l.bars[5].bal[0]), 0.03)     // mismo acorde, otro reparto de graves
        let best = try XCTUnwrap(l.combos.first)
        XCTAssertEqual(best.chords, ["Am", "F", "C", "G"]); XCTAssertTrue(best.picks.allSatisfy { $0 < 4 || $0 >= 8 })
    }

    func testPatternsFindPeriodAndIgnoreOddBar() throws {
        let (x, rate) = progression(bars: 10)
        let a = try XCTUnwrap(Harmony.analyze(x, rate: rate, bpm: 100))
        let best = try XCTUnwrap(a.bestPattern)
        XCTAssertEqual(best.period, 4); XCTAssertEqual(a.patterns.map(\.period), [1, 2, 3, 4])
        XCTAssertEqual(a.patterns[3].chords, ["Am", "F", "C", "G"]); XCTAssertEqual(a.patterns[0].chords.count, 1)
        XCTAssertGreaterThan(a.patterns[3].strength, a.patterns[0].strength + 0.05)
        XCTAssertGreaterThan(a.patterns[3].strength, a.patterns[1].strength + 0.05)
        XCTAssertGreaterThanOrEqual(best.repeats, 2)
        // Am F Eb G Am F C G Am F C G: el Eb queda fuera, manda el compás típico de cada posición
        let (y, r2) = progression(sequence: [0, 1, 4, 3, 0, 1, 2, 3, 0, 1, 2, 3], bars: 12)
        let e = try XCTUnwrap(Harmony.analyze(y, rate: r2, bpm: 100))
        XCTAssertEqual(e.bestPattern?.period, 4); XCTAssertEqual(e.patterns[3].chords, ["Am", "F", "C", "G"]); XCTAssertFalse(e.patterns[3].picks.contains(2))
        XCTAssertEqual(Harmony.mergeRanges([0..<10, 10..<20, 30..<40]), [0..<20, 30..<40])
        XCTAssertNil(Harmony.detectPatterns(a, Array(a.bars.prefix(1))).best)
    }

    func testStylesBuildArrangementsAndPump() throws {
        let (x, rate) = progression(sequence: [0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3], bars: 12, hatBars: 4..<8)
        let a = try XCTUnwrap(Harmony.analyze(x, rate: rate, bpm: 100))
        let dp = Harmony.layout(a, downbeat: a.downbeat, want: Harmony.Style.daftpunk.want, style: .daftpunk)
        let ce = Harmony.layout(a, downbeat: a.downbeat, want: Harmony.Style.cerati.want, style: .cerati)
        let li = Harmony.layout(a, downbeat: a.downbeat, want: 4, style: .libre)
        XCTAssertEqual(dp.arranged.map(\.name), ["A A A B", "A A B B"])
        let d = dp.arranged[0].picks
        XCTAssertEqual(d.count, 4); XCTAssertEqual(Array(d[0..<3]), [d[0], d[0], d[0]]); XCTAssertNotEqual(d[3], d[0])
        XCTAssertNotEqual(dp.bars[d[0]].rhy, dp.bars[d[3]].rhy)
        XCTAssertTrue(dp.combos.allSatisfy { $0.bars == 2 }); XCTAssertTrue(ce.combos.allSatisfy { $0.bars == 4 })
        let c = try XCTUnwrap(ce.arranged.first)
        XCTAssertEqual(c.name, "A B A C"); XCTAssertEqual(c.picks[0], c.picks[2]); XCTAssertEqual(Set([c.picks[0], c.picks[1], c.picks[3]]).count, 3)
        XCTAssertTrue(li.arranged.isEmpty); XCTAssertEqual(li.combos.first?.bars, 4)
        let env = Harmony.pump([Float](repeating: 1, count: 48_000), rate: 48_000, bpm: 120, depth: 0.6)
        XCTAssertEqual(Double(env[0]), 0.4, accuracy: 0.01); XCTAssertGreaterThan(env[12_000], 0.95); XCTAssertGreaterThan(env[23_999], 0.95); XCTAssertEqual(Double(env[24_000]), 0.4, accuracy: 0.01)
        let fixed = Harmony.makeCombo(x, ranges: dp.arranged[0].ranges, rate: rate, fix: (bpm: 100, bars: 4), crossfadeMs: 4)
        XCTAssertEqual(fixed.count, Harmony.loopLength(rate: rate, bpm: 100, bars: 4))
    }

    func testGridRendersExactLengthAndEditsCells() {
        let rate = 48_000
        let chops: [[Float]] = [[Float](repeating: 0.5, count: 20_000), [Float](repeating: -0.25, count: 100_000)]
        var cells = GridSeq.emptyCells(bars: 2, steps: 8)
        cells[0] = 0; cells[4] = 1; cells[8] = 0
        let out = GridSeq.renderGrid(chops, cells: cells, bars: 2, bpm: 120, rate: rate)
        let total = 2 * 4 * 60 * rate / 120, paso = Double(total) / 16
        XCTAssertEqual(out.count, total)
        XCTAssertEqual(Double(out[100]), 0.5, accuracy: 0.1)
        XCTAssertEqual(out[Int(paso * 3)], 0)                                   // el corte corto deja silencio hasta la siguiente casilla
        XCTAssertEqual(Double(out[Int(paso * 4) + 500]), -0.25, accuracy: 0.1)
        XCTAssertLessThan(abs(out[Int(paso * 8) - 1000]), 0.3)                  // el largo se corta donde entra el siguiente
        XCTAssertEqual(Double(out[Int(paso * 8) + 100]), 0.5, accuracy: 0.1)
        let clip = GridSeq.copyCells(cells, [0, 4])
        XCTAssertEqual(clip?.items, [GridSeq.Clip.Item(offset: 0, cell: 0), GridSeq.Clip.Item(offset: 4, cell: 1)])
        let pegada = GridSeq.pasteCells(cells, clip, at: 10), limite = GridSeq.pasteCells(cells, clip, at: 14)
        XCTAssertEqual(pegada[10], 0); XCTAssertEqual(pegada[14], 1); XCTAssertEqual(pegada[0], 0)
        XCTAssertEqual(limite[14], 0); XCTAssertNil(limite[15]); XCTAssertEqual(limite.count, 16)       // lo que se sale se descarta
        let corte = GridSeq.clearCells(cells, [4])
        XCTAssertNil(corte[4]); XCTAssertEqual(corte[0], 0)
        let gr = GridSeq.resizeCells(cells, bars: 2, steps: 16, oldBars: 2, oldSteps: 8)
        XCTAssertEqual(gr[0], 0); XCTAssertEqual(gr[8], 1); XCTAssertEqual(gr[16], 0)
        XCTAssertEqual(GridSeq.resizeCells(cells, bars: 1, steps: 8, oldBars: 2, oldSteps: 8).count, 8)
        XCTAssertNil(GridSeq.copyCells(cells, []))
    }

    func testScratchMovesTheNeedleLikeAVinyl() {
        let rate = 48_000
        let x = (0..<(rate * 2)).map { Float(0.5 * sin(2 * Double.pi * 440 * Double($0) / Double(rate))) }
        func zc(_ y: [Float], _ a: Int, _ b: Int) -> Double { var c = 0; for i in (a + 1)..<b where y[i - 1] < 0 && y[i] >= 0 { c += 1 }; return Double(c) / (Double(b - a) / Double(rate)) }
        func rms(_ y: [Float], _ a: Int, _ b: Int) -> Double { (y[a..<b].reduce(0.0) { $0 + Double($1) * Double($1) } / Double(b - a)).squareRoot() }
        let beat = Int((60.0 * Double(rate) / 120).rounded())
        func go(_ k: Scratch.Kind, depth: Double = 0.8) -> [Float] { Scratch.scratch(x, from: 0, to: x.count, rate: rate, kind: k, bpm: 120, beats: 4, depth: depth) }
        let baby = go(.baby), chirp = go(.chirp), tape = go(.tape), stut = go(.stutter)
        XCTAssertEqual([baby.count, chirp.count, tape.count, stut.count], [4 * beat, 4 * beat, 4 * beat, 4 * beat])
        let tonos = (0..<8).map { zc(baby, $0 * beat / 8, ($0 + 1) * beat / 8) }
        XCTAssertGreaterThan(tonos.max()!, tonos.min()! * 2)                      // el tono sube y baja con la velocidad de la aguja
        XCTAssertGreaterThan(rms(chirp, beat / 10, beat * 4 / 10), 0.1); XCTAssertLessThan(rms(chirp, beat * 6 / 10, beat * 9 / 10), 0.01)
        XCTAssertLessThan(zc(tape, beat * 3, beat * 38 / 10), zc(tape, 0, beat / 2) * 0.7)       // el plato se frena: el tono cae
        let q = beat / 4
        XCTAssertGreaterThan(rms(stut, q / 10, q * 6 / 10), 0.1); XCTAssertLessThan(rms(stut, q * 8 / 10, q * 97 / 100), 0.01)
        XCTAssertTrue(Scratch.scratch(x, from: 0, to: 500, rate: rate).isEmpty)
        XCTAssertEqual(Scratch.scratch(x, from: 1000, to: 30000, rate: rate, kind: .baby, bpm: 120, beats: 4).count, 4 * beat)
    }

    func testLevelingEqualizesTypicalLevelAndRespectsCeiling() {
        let rate = 48_000
        let pad = (0..<(rate * 3)).map { Float(0.5 * sin(2 * Double.pi * 220 * Double($0) / Double(rate))) }
        var golpe = [Float](repeating: 0, count: rate * 3)
        for i in 0..<4000 { golpe[i] = Float(0.9 * sin(2 * Double.pi * 120 * Double(i) / Double(rate)) * exp(-Double(i) / 700)) }
        let suave = (0..<(rate * 2)).map { Float(0.02 * sin(2 * Double.pi * 330 * Double($0) / Double(rate))) }
        let a = Level.levelTo(pad, rate: rate), b = Level.levelTo(golpe, rate: rate), c = Level.levelTo(suave, rate: rate)
        XCTAssertEqual(a.afterDB, Level.defaultTargetDB, accuracy: 0.6); XCTAssertEqual(c.afterDB, Level.defaultTargetDB, accuracy: 0.6)
        XCTAssertGreaterThan(b.afterDB, Level.defaultTargetDB - 10); XCTAssertLessThanOrEqual(b.afterDB, a.afterDB + 1)
        let ceil = Float(pow(10, Level.ceilingDB / 20))
        for r in [a, b, c] { XCTAssertLessThanOrEqual(r.audio.map { abs($0) }.max() ?? 0, ceil + 1e-3) }
        XCTAssertFalse(a.limited); XCTAssertFalse(c.limited); XCTAssertTrue(b.audio.allSatisfy { $0.isFinite })
        XCTAssertEqual(Level.levelTo([Float](repeating: 0, count: 1000), rate: rate).gainDB, 0)
        XCTAssertEqual(Level.levelTo(pad, rate: rate, targetDB: -30).afterDB, -30, accuracy: 0.6)
        XCTAssertEqual(Level.Kind.allCases.map(\.rawValue), ["libre", "textura", "bajo", "bateria"])
        XCTAssertEqual(QuickSave.autoName(count: 2, prefix: "textura"), "textura_003")
    }

    func testImportReadsStereoAsMonoKeepingRateAndNamesFromFile() throws {
        let rate = 44_100.0, n = 4_410
        let url = FileManager.default.temporaryDirectory.appendingPathComponent("Pearls_Sade.wav")
        try? FileManager.default.removeItem(at: url)
        do {
            let settings: [String: Any] = [AVFormatIDKey: kAudioFormatLinearPCM, AVSampleRateKey: rate, AVNumberOfChannelsKey: 2, AVLinearPCMBitDepthKey: 16,
                                           AVLinearPCMIsFloatKey: false, AVLinearPCMIsBigEndianKey: false]
            let file = try AVAudioFile(forWriting: url, settings: settings)
            let buf = try XCTUnwrap(AVAudioPCMBuffer(pcmFormat: file.processingFormat, frameCapacity: AVAudioFrameCount(n)))
            buf.frameLength = AVAudioFrameCount(n)
            let l = try XCTUnwrap(buf.floatChannelData)
            for i in 0..<n { l[0][i] = 0.75; l[1][i] = 0.25 }
            try file.write(from: buf)
        }
        let item = try AudioImport.read(url)
        XCTAssertEqual(item.rate, 44_100); XCTAssertEqual(item.samples.count, n); XCTAssertEqual(item.name, "Pearls Sade")
        XCTAssertEqual(Double(item.samples[100]), 0.5, accuracy: 0.01)                  // estéreo → mono (promedio)
        XCTAssertEqual(AudioImport.baseName("a.b.c.mp3"), "a.b.c"); XCTAssertEqual(AudioImport.baseName(".wav"), "Sonido importado"); XCTAssertEqual(AudioImport.baseName(""), "Sonido importado")
        XCTAssertThrowsError(try AudioImport.read(FileManager.default.temporaryDirectory.appendingPathComponent("no-existe.wav")))
        XCTAssertEqual(Level.defaultTargetDB, -30)
    }

    func testFixedBpmKeepsPitchWithWsola() {
        let rate = 48_000
        let x = (0..<(rate * 4)).map { Float(0.5 * sin(2 * Double.pi * 440 * Double($0) / Double(rate))) }
        func zc(_ y: [Float]) -> Double { var c = 0; for i in 1..<y.count where y[i - 1] < 0 && y[i] >= 0 { c += 1 }; return Double(c) / (Double(y.count) / Double(rate)) }
        func rms(_ y: [Float]) -> Double { (y.reduce(0.0) { $0 + Double($1) * Double($1) } / Double(y.count)).squareRoot() }
        for pct in [-6.0, -2.0, 2.0, 6.0] {
            let n = Int((Double(x.count) * (1 + pct / 100)).rounded())
            let w = Harmony.wsolaStretch(x, n, rate: rate), q = Harmony.fitLength(x, n)
            XCTAssertEqual(w.count, n)
            XCTAssertEqual(zc(w), 440, accuracy: 2)                               // el tono no cambia
            XCTAssertEqual(rms(w) / rms(x), 1, accuracy: 0.05)
            var jump: Float = 0
            for i in 1..<w.count { jump = max(jump, abs(w[i] - w[i - 1])) }
            XCTAssertLessThan(jump, 0.1)
            if pct == 6 { XCTAssertGreaterThan(abs(zc(q) - 440), 15) }            // remuestrear a +6 % desafina más de un semitono
        }
        let n2 = Int((Double(x.count) * 1.003).rounded()), t = Harmony.fitTempo(x, n2, rate: rate)
        XCTAssertEqual(t.count, n2); XCTAssertEqual(zc(t), 440, accuracy: 2)
        XCTAssertEqual(Harmony.wsolaStretch([Float](repeating: 0.1, count: 100), 150, rate: rate).count, 150)
        XCTAssertEqual(Harmony.wsolaStretch(x, x.count, rate: rate).count, x.count)
    }

    // MARK: invertir

    func testReverse() {
        XCTAssertEqual(Creative.reverseRange([1, 2, 3, 4, 5], from: 1, to: 4), [1, 4, 3, 2, 5])
        XCTAssertEqual(Creative.reverseRange(Creative.reverseRange([1, 2, 3, 4, 5])), [1, 2, 3, 4, 5])
        XCTAssertEqual(Creative.reverseRange([1, 2, 3], from: -5, to: 99), [3, 2, 1])
        XCTAssertTrue(Creative.reverseRange([]).isEmpty)
    }

    // MARK: colchón sostenido

    func testPadStretchKeepsPitchAndLevel() {
        let rate = 48000, n = rate * 2
        let x: [Float] = (0..<n).map { i in
            let t = Double(i) / Double(rate)
            return Float(0.4 * (sin(2 * Double.pi * 440 * t) + 0.4 * sin(2 * Double.pi * 880 * t)) * exp(-t * 2.5) * min(1, t * 50))
        }
        func rms(_ y: [Float], _ a: Int, _ b: Int) -> Double {
            var e = 0.0
            for i in a..<b { e += Double(y[i]) * Double(y[i]) }
            return (e / Double(b - a)).squareRoot()
        }
        let y = Creative.padStretch(x, factor: 8, rate: rate, sustain: true), flat = Creative.padStretch(x, factor: 8, rate: rate, sustain: false)
        XCTAssertEqual(y.count, n * 8)
        XCTAssertEqual(rms(y, 0, y.count) / rms(x, 0, n), 1, accuracy: 0.15)
        XCTAssertLessThan(y.map(abs).max() ?? 1, 0.99)
        XCTAssertEqual(Creative.padStretch(x, factor: 8, rate: rate, sustain: true), y)                  // determinista
        // el tono dominante sigue en ~440 Hz
        let N = 16384, st = y.count / 2
        var re = (0..<N).map { Double(y[st + $0]) * (0.5 - 0.5 * cos(2 * Double.pi * Double($0) / Double(N))) }, im = [Double](repeating: 0, count: N)
        NoiseReduction.fft(&re, &im, inverse: false)
        var bi = 1, bm = 0.0
        for k in 1..<(N / 2) { let m = (re[k] * re[k] + im[k] * im[k]).squareRoot(); if m > bm { bm = m; bi = k } }
        XCTAssertEqual(Double(bi) * Double(rate) / Double(N), 440, accuracy: 6)
        // «Sostener» deja el colchón más parejo: la caída entre el primer y el último cuarto es mucho menor
        func drop(_ v: [Float]) -> Double { rms(v, 0, v.count / 4) / rms(v, v.count * 3 / 4, v.count) }
        XCTAssertLessThan(drop(y), drop(flat) / 3)
        XCTAssertEqual(Creative.padStretch([Float](repeating: 0, count: 10), factor: 8, rate: rate).count, 10)
        XCTAssertEqual(Creative.padStretch(x, factor: 1, rate: rate), x)
    }

    // MARK: loop continuo sin pulso

    func testSeamlessLoop() {
        let rate = 48000, n = rate * 8
        let x: [Float] = (0..<n).map { i in
            let t = Double(i) / Double(rate)
            let s = sin(2 * Double.pi * 220 * t + 0.8 * sin(2 * Double.pi * 0.3 * t)) + 0.7 * sin(2 * Double.pi * 277.2 * t + 0.5 * sin(2 * Double.pi * 0.17 * t)) + 0.5 * sin(2 * Double.pi * 329.6 * t)
            return Float(0.25 * s * (0.8 + 0.2 * sin(2 * Double.pi * 0.23 * t)))
        }
        let a = rate, b = Int(Double(rate) * 6.3)
        let crudo = Array(x[a..<b]), afinado = Creative.loopSeamless(x, from: a, to: b, rate: rate, crossSec: 1, refine: true)
        let sinAfinar = Creative.loopSeamless(x, from: a, to: b, rate: rate, crossSec: 1, refine: false)
        XCTAssertGreaterThan(Creative.seamJump(crudo), 10)
        XCTAssertLessThan(Creative.seamJump(afinado), 2.5)
        XCTAssertLessThan(Creative.seamJump(sinAfinar), 6)
        XCTAssertEqual(sinAfinar.count, b - a - rate)
        XCTAssertGreaterThan(afinado.count, rate * 2)
        XCTAssertLessThan(afinado.map(abs).max() ?? 9, 1)
        // un seno estacionario conserva su nivel en el empalme (el afinado alinea las fases)
        let seno: [Float] = (0..<n).map { 0.4 * Float(sin(2 * Double.pi * 220.37 * Double($0) / Double(rate))) }
        let l = Creative.loopSeamless(seno, from: a, to: b, rate: rate, crossSec: 1, refine: true)
        func rms(_ v: ArraySlice<Float>) -> Double { (v.reduce(0.0) { $0 + Double($1) * Double($1) } / Double(v.count)).squareRoot() }
        XCTAssertEqual(rms(l[0..<rate]) / rms(l[rate...]), 1, accuracy: 0.07)
        // tramo muy corto o fuera de rango: no hace nada
        XCTAssertEqual(Creative.loopSeamless(x, from: 0, to: 1000, rate: rate), x)
    }

    // MARK: Materia prima: modelo, favoritos, filtros, zip y respaldo

    func testOldIndexDecodesWithDefaults() throws {
        let json = #"[{"id":"6F9619FF-8B86-D011-B42D-00C04FC964FF","name":"Viejo","folder":"Voz","tags":["x"],"sampleRate":48000,"effects":{},"created":1000,"duration":1.5}]"#
        let s = try JSONDecoder().decode([Sample].self, from: Data(json.utf8))[0]
        XCTAssertEqual(s.name, "Viejo"); XCTAssertEqual(s.tags, ["x"])
        XCTAssertFalse(s.favorite); XCTAssertEqual(s.status, "crudo"); XCTAssertEqual(s.origin, ""); XCTAssertFalse(s.replaced); XCTAssertNil(s.key)
    }

    func testNewFieldsRoundTrip() throws {
        var s = Sample(name: "Pad", sampleRate: 48000)
        s.favorite = true; s.status = "listo"; s.origin = "Disco X, 1:20"; s.replaced = true; s.key = "Am"; s.process = ["bucle 200 ms"]
        let back = try JSONDecoder().decode(Sample.self, from: JSONEncoder().encode(s))
        XCTAssertEqual(back, s)
    }

    @MainActor func testFavoritesFilterAndSort() throws {
        let dir = FileManager.default.temporaryDirectory.appendingPathComponent("lib-\(UUID().uuidString)")
        let lib = LibraryStore(directory: dir)
        lib.clearFilters(); lib.sort = .fecha
        let a = try XCTUnwrap(lib.add(name: "charlie", audio: [Float](repeating: 0.1, count: 4800), sampleRate: 48000))
        let b = try XCTUnwrap(lib.add(name: "alfa", audio: [Float](repeating: 0.1, count: 48000), sampleRate: 48000))
        _ = lib.add(name: "bravo", audio: [Float](repeating: 0.1, count: 24000), sampleRate: 48000)
        lib.toggleFavorite(a)
        lib.sort = .nombre; XCTAssertEqual(lib.filtered.map(\.name), ["alfa", "bravo", "charlie"])
        lib.sort = .duracion; XCTAssertEqual(lib.filtered.map(\.name), ["alfa", "bravo", "charlie"])
        lib.sort = .favoritos; XCTAssertEqual(lib.filtered.first?.name, "charlie")
        lib.onlyFavorites = true; XCTAssertEqual(lib.filtered.map(\.name), ["charlie"])
        lib.onlyFavorites = false
        var u = b; u.status = "listo"; u.tags = ["cálido", "suave"]; u.origin = "Mi balcón"; lib.update(u)
        lib.statusFilter = "listo"; XCTAssertEqual(lib.filtered.map(\.name), ["alfa"])
        lib.statusFilter = ""; lib.tagFilter = ["cálido", "suave"]; XCTAssertEqual(lib.filtered.map(\.name), ["alfa"])
        lib.tagFilter = ["cálido", "oscuro"]; XCTAssertTrue(lib.filtered.isEmpty)
        lib.tagFilter = []; lib.originFilter = "balcón"; XCTAssertEqual(lib.filtered.map(\.name), ["alfa"])
        lib.clearFilters(); lib.sort = .fecha
        XCTAssertFalse(lib.filterActive)
    }

    func testZipRoundTripAndCRC() throws {
        XCTAssertEqual(Zip.crc32(Data("123456789".utf8)), 0xCBF43926)
        let es = [Zip.Entry(name: "a/ñ.wav", data: Data([1, 2, 3])), Zip.Entry(name: "lista.txt", data: Data("hola".utf8))]
        let back = try Zip.read(Zip.make(es))
        XCTAssertEqual(back.map(\.name), ["a/ñ.wav", "lista.txt"]); XCTAssertEqual(back[0].data, Data([1, 2, 3])); XCTAssertEqual(back[1].data, Data("hola".utf8))
        XCTAssertThrowsError(try Zip.read(Data("esto no es un zip".utf8)))
    }

    @MainActor func testBackupAndRestoreKeepsMetadata() throws {
        let d1 = FileManager.default.temporaryDirectory.appendingPathComponent("lib-\(UUID().uuidString)")
        let d2 = FileManager.default.temporaryDirectory.appendingPathComponent("lib-\(UUID().uuidString)")
        let a = LibraryStore(directory: d1)
        var s = try XCTUnwrap(a.add(name: "Pad", audio: (0..<4800).map { Float(sin(Double($0) * 0.05)) * 0.5 }, sampleRate: 48000))
        s.favorite = true; s.tags = ["etéreo"]; s.origin = "Sade"; s.key = "Am"; s.status = "procesado"; a.update(s)
        let zip = try Backup.make(a)
        let b = LibraryStore(directory: d2)
        let r = try Backup.restore(from: zip, into: b)
        XCTAssertEqual(r, Backup.Report(added: 1, skipped: 0, bad: 0))
        XCTAssertEqual(b.samples.first, s)
        XCTAssertEqual(b.audio(for: s).count, 4800)
        XCTAssertEqual(try Backup.restore(from: zip, into: b), Backup.Report(added: 0, skipped: 1, bad: 0))   // no duplica
        let bad = FileManager.default.temporaryDirectory.appendingPathComponent("malo.zip")
        try Data("no es un zip".utf8).write(to: bad)
        XCTAssertThrowsError(try Backup.restore(from: bad, into: b))
    }

    func testMateriaBestWindowAndCut() {
        let rate = 48_000
        let x: [Float] = (0..<(rate * 12)).map { k in (k > rate * 6 && k < rate * 10 ? 0.5 : 0.02) * Float(sin(Double(k) * 0.05)) }
        let w = Materia.bestWindow(x, rate: rate, seconds: 4)
        XCTAssertGreaterThan(w.start * 12, 5.8); XCTAssertLessThan(w.start * 12, 6.3)
        let f = Materia.cut(x, rate: rate, start: w.start, end: w.end)
        XCTAssertEqual(Double(f.count) / Double(rate), 4, accuracy: 0.05)
        XCTAssertLessThan(abs(f.first ?? 1), 0.001); XCTAssertLessThan(abs(f.last ?? 1), 0.001)
        XCTAssertNotNil(Materia.advice(seconds: 7)); XCTAssertNotNil(Materia.advice(seconds: 1)); XCTAssertNil(Materia.advice(seconds: 3.5))
        XCTAssertEqual(Materia.bestWindow(x, rate: rate, seconds: 99).start, 0)
    }

    func testPadLabCrossLoopRemovesJump() {
        let rate = 48_000
        let x: [Float] = (0..<(rate * 2)).map { k in 0.6 * Float(sin(Double(k) * 0.031)) + 0.3 * (Float(k) / Float(rate) - 1) }
        let y = PadLab.crossLoop(x, rate: rate, ms: 300)
        XCTAssertGreaterThan(Creative.seamJump(x), Creative.seamJump(y)); XCTAssertLessThan(Creative.seamJump(y), 2.0)      // empalmar muestras contiguas: el salto es de un paso normal de la onda
        XCTAssertEqual(Double(y.count) / Double(rate), 1.7, accuracy: 0.01)
    }

    func testPadLabProcessPeakPitchFiltersAndLayers() {
        let rate = 48_000
        func tone(_ hz: Double) -> [Float] { (0..<rate).map { 0.4 * Float(sin(2 * Double.pi * hz * Double($0) / Double(rate))) } }
        let l1 = PadLab.Layer(id: UUID(), name: "a", audio: tone(200), rate: rate)
        let plain = PadLab.process([l1], PadLab.Params())
        XCTAssertEqual(plain.count, 38_400)                                                    // 1 s menos los 200 ms del fundido cruzado
        XCTAssertEqual(Editing.peakDB(plain), -1, accuracy: 0.2)
        var down = PadLab.Params(); down.pitch = -12
        XCTAssertEqual(PadLab.process([l1], down).count, 76_800, accuracy: 4)               // una octava abajo dura el doble
        // pasa-bajos: una mezcla de 200 Hz y 6 kHz queda casi sin la parte aguda (menos «rugosa»)
        let mixTone = zip(tone(200), tone(6000)).map { $0 + $1 }
        let l2 = PadLab.Layer(id: UUID(), name: "m", audio: mixTone, rate: rate)
        func rough(_ x: [Float]) -> Float {
            var d: Float = 0, e: Float = 0
            for i in 1..<x.count { d += (x[i] - x[i - 1]) * (x[i] - x[i - 1]); e += x[i] * x[i] }
            return d / max(e, 1e-9)
        }
        var lp = PadLab.Params(); lp.lp = 20
        XCTAssertLessThan(rough(PadLab.process([l2], lp)), rough(PadLab.process([l2], PadLab.Params())) * 0.3)
        var two = PadLab.Params(); two.mix = 40; two.sat = 30; two.hp = 20
        let l3 = PadLab.Layer(id: UUID(), name: "b", audio: tone(300), rate: rate, volume: 0.5, tune: 7)
        let out = PadLab.process([l1, l3], two)
        XCTAssertEqual(out.count, 38_400); XCTAssertEqual(Editing.peakDB(out), -1, accuracy: 0.2)
        XCTAssertEqual(PadLab.describe(two, [l1, l3]).first, "bucle 200 ms")
        XCTAssertTrue(PadLab.describe(two, [l1, l3]).contains { $0.hasPrefix("capas: a (vol 100 %) + b (vol 50 %, +7 st)") })
        XCTAssertEqual(PadLab.noteName(0), "Do4"); XCTAssertEqual(PadLab.noteName(13), "Do#5"); XCTAssertEqual(PadLab.noteName(-1), "Si3")
    }

    func testTempoAnalyze() {
        func track(_ bpm: Double, rate: Int) -> [Float] {
            var x = [Float](repeating: 0, count: rate * 10)
            var t = 0.1
            while t < 9.9 {
                let s = Int(t * Double(rate))
                for j in 0..<2400 where s + j < x.count { x[s + j] += 0.8 * Float(sin(2 * Double.pi * 180 * Double(j) / Double(rate)) * exp(-Double(j) / 500)) }
                t += 60 / bpm
            }
            return x
        }
        for bpm in [90.0, 100, 120] {
            guard case .bpm(let b, _) = Tempo.analyze(track(bpm, rate: 48_000), rate: 48_000) else { return XCTFail("sin pulso a \(bpm)") }
            XCTAssertEqual(b, bpm, accuracy: 3)
        }
        XCTAssertEqual(Tempo.analyze([Float](repeating: 0, count: 480_000), rate: 48_000), .failed("No oigo nada. Acerca el micrófono al aparato o sube su volumen."))
        if case .failed(let m) = Tempo.analyze([Float](repeating: 0.5, count: 1000), rate: 48_000) { XCTAssertTrue(m.contains("audio suficiente")) } else { XCTFail() }
        XCTAssertEqual(Tempo.alternatives(96), [48, 192]); XCTAssertEqual(Tempo.alternatives(200), [100]); XCTAssertEqual(Tempo.alternatives(45), [90])
        XCTAssertEqual([Tempo.label(0.5), Tempo.label(0.2), Tempo.label(0.05)], ["buena", "regular", "dudosa"])
    }

    func testKoExportProcessAndNames() {
        let rate = 48_000
        let x: [Float] = (0..<(rate * 2)).map { k in (k < rate / 2 ? 0.0005 : 0.2) * Float(sin(Double(k) * 0.05)) }
        let r = KoExport.process(x, rate: rate, KoExport.Options())
        XCTAssertEqual(r.rate, 46_875); XCTAssertFalse(r.silent)
        XCTAssertEqual(Double(r.audio.count) / 46_875, 1.5, accuracy: 0.05)             // se fue el medio segundo inicial
        XCTAssertEqual(Editing.peakDB(r.audio), -1, accuracy: 0.3)
        XCTAssertLessThan(abs(r.audio.first ?? 1), 0.001); XCTAssertLessThan(abs(r.audio.last ?? 1), 0.001)
        XCTAssertTrue(KoExport.process([Float](repeating: 0, count: 1000), rate: rate, KoExport.Options()).silent)
        var s = Sample(name: "Pad cálido ñandú!!", sampleRate: rate); s.key = "Am"
        XCTAssertEqual(KoExport.fileName(s, number: 1), "001_pad_calido_nandu_Am.wav")
        var t = Sample(name: "Pad", sampleRate: rate); t.key = "C#m"; t.bpm = 92.4
        XCTAssertEqual(KoExport.fileName(t, number: 2), "002_pad_Csm_92bpm.wav")
        XCTAssertEqual(KoExport.fileName(Sample(name: "Textura de lluvia muy larga en el balcón", sampleRate: rate), number: 12), "012_textura_de_lluvi.wav")
        XCTAssertEqual(KoExport.fileName(Sample(name: "***", sampleRate: rate), number: 103), "103_sonido.wav")
        var u = Sample(name: "pad Am", sampleRate: rate); u.key = "Am"
        XCTAssertEqual(KoExport.fileName(u, number: 5), "005_pad_am.wav")
    }

    func testKoExportBatchZip() throws {
        let rate = 48_000
        var a = Sample(name: "pad uno", sampleRate: rate); a.origin = "Sade, 1:20"; a.process = ["bucle 200 ms"]; a.key = "Am"
        let b = Sample(name: "vacío", sampleRate: rate)
        let c = Sample(name: "golpe", sampleRate: rate)
        let tone: [Float] = (0..<rate).map { 0.4 * Float(sin(Double($0) * 0.05)) }
        let r = KoExport.build([a, b, c], audio: { $0.name == "vacío" ? [] : tone }, opts: KoExport.Options())
        XCTAssertEqual(r.skipped, ["vacío (sin audio)"])
        let back = try Zip.read(Zip.make(r.entries))
        XCTAssertEqual(back.map(\.name), ["001_pad_uno_Am.wav", "002_golpe.wav", "lista.txt"])
        let txt = String(decoding: back[2].data, as: UTF8.self)
        XCTAssertTrue(txt.contains("origen: Sade, 1:20")); XCTAssertTrue(txt.contains("procesos: bucle 200 ms")); XCTAssertTrue(txt.contains("origen: (sin anotar)"))
        XCTAssertEqual(WavIO.decode(back[0].data)?.sampleRate, 46_875)
    }

    // MARK: Efectos de carácter (estilo SP-404MKII)

    private func harmonicVoice(_ hz: Double, seconds: Double, rate: Int) -> [Float] {
        let n = Int(seconds * Double(rate))
        return (0..<n).map { k -> Float in
            var s = 0.0
            for h in 1...10 { s += sin(2 * Double.pi * hz * Double(h) * Double(k) / Double(rate)) / Double(h) }
            return Float(0.25 * s)
        }
    }
    private func medianF0(_ x: [Float], rate: Int) -> Double {
        let v = Fx404.trackPitch(x, rate).f0.filter { $0 > 0 }.sorted()
        return v.isEmpty ? 0 : v[v.count >> 1]
    }
    private func rmsOf(_ x: [Float]) -> Double { (x.reduce(0.0) { $0 + Double($1) * Double($1) } / Double(max(1, x.count))).squareRoot() }
    private func roughness(_ x: [Float]) -> Double {
        var d = 0.0, e = 0.0
        for i in 1..<x.count { let q = Double(x[i] - x[i - 1]); d += q * q; e += Double(x[i]) * Double(x[i]) }
        return d / max(e, 1e-12)
    }

    func testFx404EffectsKeepLengthAreDeterministicAndDoNotClip() {
        let rate = 48_000, x = harmonicVoice(220, seconds: 1.5, rate: rate)
        XCTAssertEqual(Fx404.order, [.cassette, .vinyl404, .vinyl303, .chorus, .autopitch])
        for id in Fx404.order {
            let a = Fx404.apply(id, x, rate: rate), b = Fx404.apply(id, x, rate: rate)
            XCTAssertEqual(a.count, x.count, "\(id)")
            XCTAssertTrue(a.allSatisfy { $0.isFinite }, "\(id)")
            XCTAssertEqual(a, b, "\(id) no es determinista")
            XCTAssertLessThanOrEqual(a.map(abs).max() ?? 0, 0.9801, "\(id)")
            XCTAssertTrue(zip(a, x).contains { abs($0 - $1) > 1e-3 }, "\(id) no cambia nada")
        }
        XCTAssertEqual(Fx404.apply(.chorus, [], rate: rate), [])
    }

    func testFx404ParamsAreClampedAndDescribed() {
        let p = Fx404.params(.cassette, ["age": 999, "tone": .nan, "hiss": -5])
        XCTAssertEqual(p["age"], 60); XCTAssertEqual(p["tone"], 40); XCTAssertEqual(p["hiss"], 0)
        XCTAssertEqual(Fx404.params(.autopitch, ["key": 99])["key"], 0); XCTAssertEqual(Fx404.params(.autopitch, ["robot": 1])["robot"], 1)
        let d = Fx404.describe(.autopitch, ["key": 4, "robot": 1])
        XCTAssertTrue(d.hasPrefix("Auto Pitch")); XCTAssertTrue(d.contains("Tonalidad Do")); XCTAssertTrue(d.contains("Robot"))
        XCTAssertEqual(Fx404.defaults(.chorus)["rate"], 1.4)
        XCTAssertEqual(Fx404.num(1.4), "1,4"); XCTAssertEqual(Fx404.num(45), "45")
    }

    func testFx404ChorusBalanceLevelAndEQ() {
        let rate = 48_000, x = harmonicVoice(220, seconds: 1, rate: rate)
        let dry = Fx404.apply(.chorus, x, rate: rate, ["balance": 0, "level": 100])
        XCTAssertEqual(zip(dry, x).map { abs($0 - $1) }.max() ?? 1, 0, accuracy: 1e-6)
        let low = Fx404.apply(.chorus, x, rate: rate, ["balance": 0, "level": 50])
        XCTAssertEqual(rmsOf(low) / rmsOf(dry), 0.1, accuracy: 0.01)                                // nivel 50 = −20 dB
        let bass = Fx404.apply(.chorus, x, rate: rate, ["balance": 100, "eqLow": 15, "depth": 0]), flat = Fx404.apply(.chorus, x, rate: rate, ["balance": 100, "eqLow": 0, "depth": 0])
        XCTAssertGreaterThan(rmsOf(bass) / rmsOf(flat), 1.5)
    }

    func testFx404CassetteAndVinylShapeTheSound() {
        let rate = 48_000
        let x: [Float] = (0..<(rate * 2)).map { k in Float(0.3 * sin(2 * Double.pi * 300 * Double(k) / Double(rate)) + 0.1 * sin(2 * Double.pi * 7000 * Double(k) / Double(rate))) }
        let fresh = Fx404.apply(.cassette, x, rate: rate, ["age": 0, "tone": 100, "hiss": 0, "drive": 0, "wow": 0, "catch": 0])
        let old = Fx404.apply(.cassette, x, rate: rate, ["age": 60, "tone": 100, "hiss": 0, "drive": 0, "wow": 0, "catch": 0])
        XCTAssertLessThan(roughness(old) / roughness(fresh), 0.6)                                    // la edad quita agudos
        let open = Fx404.apply(.vinyl404, x, rate: rate, ["frequency": 0, "noise": 0, "wow": 0]), closed = Fx404.apply(.vinyl404, x, rate: rate, ["frequency": 100, "noise": 0, "wow": 0])
        XCTAssertLessThan(roughness(closed) / roughness(open), 0.6)                                  // FREQUENCY cierra la banda
        let noisy = Fx404.apply(.vinyl404, x, rate: rate, ["frequency": 0, "noise": 100, "wow": 0])
        XCTAssertGreaterThan(rmsOf(zip(noisy, open).map { $0 - $1 }) / rmsOf(open), 0.05)           // el ruido se oye
        let w0 = Fx404.apply(.vinyl303, x, rate: rate, ["comp": 0, "noise": 0, "wow": 0, "level": 100]), w1 = Fx404.apply(.vinyl303, x, rate: rate, ["comp": 0, "noise": 0, "wow": 100, "level": 100])
        XCTAssertLessThan(zip(w0, x).map { abs($0 - $1) }.max() ?? 1, 1e-3)                         // sin wow no cambia el tono
        XCTAssertGreaterThan(zip(w1, x).map { abs($0 - $1) }.max() ?? 0, 0.05)
    }

    func testFx404AutoPitchShiftsSnapsAndRobot() {
        let rate = 48_000, v220 = harmonicVoice(220, seconds: 1.5, rate: rate)
        func ap(_ x: [Float], _ p: Fx404.Params) -> [Float] { Fx404.apply(.autopitch, x, rate: rate, ["balance": 100, "atPitch": 100].merging(p) { $1 }) }
        let base = medianF0(v220, rate: rate)
        XCTAssertEqual(base, 220, accuracy: 2)
        XCTAssertEqual(medianF0(ap(v220, ["pitch": 100, "atPitch": 0]), rate: rate) / base, 2, accuracy: 0.06)     // +12 semitonos
        XCTAssertEqual(medianF0(ap(v220, ["pitch": -100, "atPitch": 0]), rate: rate) / base, 0.5, accuracy: 0.02)
        XCTAssertEqual(medianF0(ap(harmonicVoice(240, seconds: 1.5, rate: rate), [:]), rate: rate), 246.9, accuracy: 3)    // cromático: 240 Hz → Si3
        XCTAssertEqual(medianF0(ap(harmonicVoice(230, seconds: 1.5, rate: rate), ["key": 4]), rate: rate), 220, accuracy: 3)   // en Do mayor, 230 Hz cae en La3
        XCTAssertEqual(medianF0(ap(harmonicVoice(240, seconds: 1.5, rate: rate), ["atPitch": 0]), rate: rate), 240, accuracy: 3)  // sin corrección se queda igual
        let glide: [Float] = (0..<(rate * 3 / 2)).map { k in
            let hz = 200 + 80 * Double(k) / Double(rate * 3 / 2)
            var s = 0.0
            for h in 1...8 { s += sin(2 * Double.pi * hz * Double(h) * Double(k) / Double(rate)) / Double(h) }
            return Float(0.25 * s)
        }
        XCTAssertEqual(medianF0(ap(glide, ["robot": 1]), rate: rate), 277.2, accuracy: 4)                // toda la frase en una nota
    }

    // MARK: Cadena de efectos, granular, destrucción, delay y reverb, ritmo y variaciones

    private func zcr(_ a: [Float]) -> Double {
        var c = 0
        for i in 1..<a.count where (a[i] >= 0) != (a[i - 1] >= 0) { c += 1 }
        return Double(c) / Double(max(1, a.count))
    }
    private func mag(_ a: [Float], _ hz: Double, rate: Int) -> Double {
        var re = 0.0, im = 0.0
        for i in a.indices { let ph = 2 * Double.pi * hz * Double(i) / Double(rate); re += Double(a[i]) * cos(ph); im += Double(a[i]) * sin(ph) }
        return (re * re + im * im).squareRoot() / Double(a.count) * 2
    }

    func testSampleRecipeRoundTripsAndOldIndexesStillLoad() throws {
        var a = Sample(name: "pad base fx", sampleRate: 48_000)
        let src = UUID()
        a.recipe = Recipe(from: src, fromName: "pad base", chain: [.make(.cassette), .make(.flanger, ["rate": 0.5]), .layer("abc", name: "otro", gain: 40)])
        let data = try JSONEncoder().encode([a])
        let back = try JSONDecoder().decode([Sample].self, from: data)
        XCTAssertEqual(back.first?.recipe?.from, src); XCTAssertEqual(back.first?.recipe?.fromName, "pad base")
        XCTAssertEqual(back.first?.recipe?.chain.map(\.fx), ["cassette", "flanger", "layer"]); XCTAssertEqual(back.first?.recipe?.chain[1].params["rate"], 0.5)
        XCTAssertEqual(back.first?.recipe?.chain.last?.ref, "abc")
        // un índice guardado antes de existir las recetas (sin la clave) sigue leyéndose
        var plain = Sample(name: "viejo", sampleRate: 48_000)
        plain.recipe = nil
        let old = try JSONDecoder().decode([Sample].self, from: try JSONEncoder().encode([plain]))
        XCTAssertNil(old.first?.recipe); XCTAssertEqual(old.first?.name, "viejo")
        let raw = #"[{"name":"x","sampleRate":44100}]"#.data(using: .utf8)!
        XCTAssertNil(try JSONDecoder().decode([Sample].self, from: raw).first?.recipe)
    }

    // MARK: memoria de estilo

    private func styleKick(_ f0: Double = 60, rate: Int = 48_000) -> [Float] {
        var x = [Float](repeating: 0, count: Int(Double(rate) * 1.5)); let o = Int(Double(rate) * 0.12)
        for i in o..<x.count { let t = Double(i - o) / Double(rate); x[i] = Float(0.9 * sin(2 * Double.pi * f0 * t) * exp(-t * 9)) }
        return x
    }
    private func stylePad(_ f: Double = 220, rate: Int = 48_000) -> [Float] {
        var x = [Float](repeating: 0, count: rate * 4); let o = Int(Double(rate) * 0.3)
        for i in o..<x.count { let t = Double(i - o) / Double(rate); x[i] = Float(0.4 * min(1, t / 0.4) * sin(2 * Double.pi * f * t) * exp(-max(0, t - 2.5) * 2)) }
        return x
    }

    func testStyleFeaturesTellAHitFromAPad() throws {
        let r = 48_000, k = try XCTUnwrap(StyleMemory.features(styleKick(), rate: r)), p = try XCTUnwrap(StyleMemory.features(stylePad(), rate: r))
        XCTAssertGreaterThan(k.onsetMs, 100); XCTAssertLessThan(k.onsetMs, 135); XCTAssertLessThan(k.decayMs, 500); XCTAssertGreaterThan(k.crest, 14)
        XCTAssertGreaterThan(p.decayMs, 2000); XCTAssertGreaterThan(p.attackMs, 200); XCTAssertGreaterThan(p.centroid, k.centroid)
        XCTAssertNil(StyleMemory.features([Float](repeating: 0, count: r), rate: r)); XCTAssertNil(StyleMemory.features([Float](repeating: 0.5, count: 100), rate: r))
    }

    func testStyleMemoryLearnsKindsTrimAndLoopHabits() throws {
        defer { StyleMemory.forget() }
        StyleMemory.forget()
        let r = 48_000
        var m = StyleMemory.Model()
        let before = StyleMemory.styleOf(try XCTUnwrap(StyleMemory.features(styleKick(70), rate: r)), m)
        XCTAssertNil(before.kind); XCTAssertEqual(before.group, "golpe")
        for i in 0..<4 {
            m = StyleMemory.learnSound(kind: "bateria", StyleMemory.features(styleKick(50 + Double(i) * 8), rate: r), m)
            m = StyleMemory.learnSound(kind: "textura", StyleMemory.features(stylePad(200 + Double(i) * 30), rate: r), m)
        }
        let gk = StyleMemory.styleOf(try XCTUnwrap(StyleMemory.features(styleKick(70), rate: r)), m), gp = StyleMemory.styleOf(try XCTUnwrap(StyleMemory.features(stylePad(300), rate: r)), m)
        XCTAssertEqual(gk.kind, "bateria"); XCTAssertEqual(gk.group, "golpe"); XCTAssertEqual(gp.kind, "textura"); XCTAssertEqual(gp.group, "sostenido"); XCTAssertGreaterThan(gk.confidence, 0.5)
        // cada sonido enseña una vez
        let once = StyleMemory.learnSound(kind: "bateria", StyleMemory.features(styleKick(), rate: r), id: "a", m), twice = StyleMemory.learnSound(kind: "bateria", StyleMemory.features(styleKick(), rate: r), id: "a", once)
        XCTAssertEqual(once.kinds["bateria"]?.n, twice.kinds["bateria"]?.n)

        let x = styleKick(), f = try XCTUnwrap(StyleMemory.features(x, rate: r))
        let s0 = try XCTUnwrap(StyleMemory.suggestTrim(x, rate: r, m))
        for _ in 0..<4 { m = StyleMemory.learnTrim(f, group: "golpe", startMs: f.onsetMs - 30, endMs: f.endMs + 150, fadeMs: 10, m) }
        let s1 = try XCTUnwrap(StyleMemory.suggestTrim(x, rate: r, m))
        XCTAssertEqual(s0.learned, 0); XCTAssertEqual(s1.learned, 4); XCTAssertLessThan(s1.a, s0.a - 700); XCTAssertGreaterThan(s1.b, s0.b + 2800); XCTAssertEqual(s1.fadeMs, 10)
        var off = m; off.on = false
        XCTAssertEqual(try XCTUnwrap(StyleMemory.suggestTrim(x, rate: r, off)).learned, 0)

        let pad = stylePad(), beat = 60.0 / 90
        let l0 = try XCTUnwrap(StyleMemory.suggestLoop(pad, rate: r, bpm: 90, bpmConfidence: 0.5, m))
        XCTAssertEqual(Double(l0.b - l0.a) / Double(r), beat * 4, accuracy: 0.1); XCTAssertEqual(l0.crossSec, 0.5); XCTAssertTrue(l0.refine)      // el empalme nunca pasa de un cuarto del loop
        for _ in 0..<3 { m = StyleMemory.learnLoop(group: "sostenido", lenSec: beat * 2, bpm: 90, crossSec: 0.5, refine: false, m) }
        let l1 = try XCTUnwrap(StyleMemory.suggestLoop(pad, rate: r, bpm: 90, bpmConfidence: 0.5, m))
        XCTAssertEqual(Double(l1.b - l1.a) / Double(r), beat * 2, accuracy: 0.1); XCTAssertEqual(l1.crossSec, 0.5); XCTAssertFalse(l1.refine); XCTAssertEqual(l1.learned, 3)
        XCTAssertFalse(StyleMemory.summary(m).isEmpty)
        XCTAssertEqual(StyleMemory.summary(StyleMemory.Model()).count, 1)
    }

    // MARK: escucha por constelación (Avery Wang)

    private func conTone(_ x: inout [Float], _ o: Int, _ len: Int, _ freqs: [Double], rate: Int, amp: Double = 0.2) {
        for i in 0..<len where o + i < x.count {
            let t = Double(i) / Double(rate), env = min(1, Double(i) / (Double(rate) * 0.01)) * exp(-t * 3)
            var v = 0.0
            for f in freqs { for h in 1...3 { v += sin(2 * Double.pi * f * Double(h) * t) / Double(h) } }
            x[o + i] += Float(amp * env * v / Double(freqs.count))
        }
    }
    private func conPattern(rate: Int) -> [Float] {
        var x = [Float](repeating: 0, count: rate * 5)
        for rep in 0..<5 { for (i, f) in [220.0, 277.2, 330.0, 262.0].enumerated() { conTone(&x, Int((Double(rep) + Double(i) * 0.25) * Double(rate)), rate / 4, [f], rate: rate) } }
        var s: UInt32 = 3
        for i in x.indices { s = s &* 1664525 &+ 1013904223; x[i] += Float(0.01 * (Double(s) / 4294967296 * 2 - 1)) }
        return x
    }

    func testConstellationFindsRepetitionPeriodAndSeamContinuity() throws {
        let rate = 48_000, pat = conPattern(rate: rate)
        let rep = Constellation.repetition(pat, rate: rate)
        XCTAssertFalse(rep.isEmpty); XCTAssertEqual(rep[0].sec, 1.0, accuracy: 0.02)
        let quiet = pat.map { $0 * 0.25 }                                                       // la constelación no depende del volumen
        XCTAssertEqual(Constellation.repetition(quiet, rate: rate).first?.sec ?? 0, rep[0].sec, accuracy: 0.05)
        var pad = [Float](repeating: 0, count: rate * 5)
        for (f, t) in [(220.0, 0.0), (247.0, 1.0), (294.0, 2.1), (349.0, 3.3), (392.0, 4.0)] { conTone(&pad, Int(t * Double(rate)), rate * 2, [f, f * 1.5], rate: rate) }
        XCTAssertTrue(Constellation.repetition(pad, rate: rate).isEmpty)                         // un pad sin repetición no inventa un periodo
        let c = Constellation.build(pat, rate: rate)
        func s(_ b: Double) -> Double { Constellation.seamScore(c, 0, Int(b * Double(rate))) ?? -1 }
        XCTAssertGreaterThan(s(1.0), 0.85); XCTAssertGreaterThan(s(2.0), 0.85); XCTAssertLessThan(s(1.125), 0.3); XCTAssertLessThan(s(1.5), s(1.0))
        let r = Constellation.refineLoopEnd(c, 0, Int(1.04 * Double(rate)))
        XCTAssertEqual(Double(r.b) / Double(rate), 1.0, accuracy: 0.03); XCTAssertGreaterThan(r.score, 0.85)
    }

    func testConstellationNoteChangesFindChordChangesAtConstantVolume() {
        let rate = 48_000
        var ch = [Float](repeating: 0, count: rate * 5)
        let chords: [[Double]] = [[220, 277, 330], [175, 220, 262], [262, 330, 392], [196, 247, 294], [220, 277, 330]]
        for (i, fr) in chords.enumerated() {
            for k in 0..<rate {
                let t = Double(i * rate + k) / Double(rate), env = min(1, Double(k) / (Double(rate) * 0.03)) * min(1, Double(rate - k) / (Double(rate) * 0.03))
                var v = 0.0
                for f in fr { v += sin(2 * Double.pi * f * t) }
                ch[i * rate + k] = Float(0.15 * v * env)
            }
        }
        let cuts = Constellation.noteChanges(ch, rate: rate).map { Double($0) / Double(rate) }
        XCTAssertEqual(cuts.count, 4)
        for (i, t) in [1.0, 2.0, 3.0, 4.0].enumerated() where i < cuts.count { XCTAssertEqual(cuts[i], t, accuracy: 0.08) }
        var fixed = [Float](repeating: 0, count: rate * 4)
        for i in fixed.indices { let t = Double(i) / Double(rate); fixed[i] = Float(0.15 * (sin(2 * Double.pi * 220 * t) + sin(2 * Double.pi * 277 * t) + sin(2 * Double.pi * 330 * t))) }
        XCTAssertTrue(Constellation.noteChanges(fixed, rate: rate).isEmpty)                      // un acorde fijo no da cortes
        XCTAssertTrue(Constellation.noteChanges([Float](repeating: 0, count: 100), rate: rate).isEmpty)
    }

    func testSmartLoopWithoutPulseUsesTheDetectedPeriod() throws {
        let rate = 48_000, pat = conPattern(rate: rate)
        let r = try XCTUnwrap(StyleMemory.suggestLoop(pat, rate: rate, bpm: nil, bpmConfidence: 0, StyleMemory.Model()))
        XCTAssertEqual(try XCTUnwrap(r.periodo), 1.0, accuracy: 0.02)
        XCTAssertGreaterThan(try XCTUnwrap(r.seam), 0.6); XCTAssertTrue(r.why.contains("se repite cada")); XCTAssertTrue(r.why.contains("continuidad espectral"))
    }

    func testLoopGesturesFrenchHouse() {
        let rate = 48_000
        var s: UInt32 = 5
        let noise: [Float] = (0..<(rate * 4)).map { _ in s = s &* 1664525 &+ 1013904223; return Float((Double(s) / 4294967296 * 2 - 1) * 0.3) }
        func hf(_ y: [Float], _ a: Double, _ b: Double) -> Double {
            var e = 0.0, t = 0.0
            for i in (Int(a * Double(rate)) + 2)..<Int(b * Double(rate)) { let d = Double(y[i] - y[i - 1]); e += d * d; t += Double(y[i] * y[i]) }
            return e / max(t, 1e-12)
        }
        let ab = LoopFx.filterSweep(noise, rate, mode: 1), ce = LoopFx.filterSweep(noise, rate, mode: 2)
        XCTAssertGreaterThan(hf(ab, 3.5, 3.9), hf(ab, 0.1, 0.5) * 5); XCTAssertGreaterThan(hf(ce, 0.1, 0.5), hf(ce, 3.5, 3.9) * 5)
        XCTAssertEqual(ab.count, noise.count); XCTAssertTrue(ab.allSatisfy { $0.isFinite }); XCTAssertEqual(LoopFx.filterSweep(noise, rate, mode: 0), noise)
        let beat = 24_000, piece = beat / 4, y = LoopFx.stutterIntro(noise, rate, bpm: 120)
        for k in 1..<4 { for i in stride(from: 200, to: piece - 200, by: 50) { XCTAssertEqual(y[k * piece + i], y[i], accuracy: 1e-6) } }
        for i in stride(from: beat + 10, to: noise.count, by: 997) { XCTAssertEqual(y[i], noise[i]) }
        XCTAssertEqual(LoopFx.stutterIntro(noise, rate, bpm: 0), noise)
        var d = [Float](repeating: 0, count: rate * 2)
        for b in 0..<4 { for i in 0..<6000 { d[b * 24_000 + i] = Float(0.9 * sin(2 * Double.pi * 60 * Double(i) / Double(rate)) * exp(-Double(i) / 2500)) } }
        for i in d.indices { d[i] += Float(0.12 * sin(2 * Double.pi * 880 * Double(i) / Double(rate))) }
        func dyn(_ a: [Float]) -> Double {
            let w = 2400
            var e: [Double] = []
            var i = 0
            while i + w <= a.count { var q = 0.0; for j in 0..<w { q += Double(a[i + j] * a[i + j]) }; e.append((q / Double(w)).squareRoot()); i += w }
            e.sort()
            return e[Int(Double(e.count) * 0.95)] / e[e.count / 2]
        }
        let g = LoopFx.glue(d, rate)
        XCTAssertLessThan(dyn(g), dyn(d)); XCTAssertTrue(g.allSatisfy { $0.isFinite })
        XCTAssertTrue(LoopFx.apply(d, rate, bpm: 120, stutter: true, glueOn: true, sweep: 1).allSatisfy { $0.isFinite })
    }

    func testKoPrepResamplesToDeviceRateAndLevels() {
        defer { UserDefaults.standard.removeObject(forKey: "koPrep") }
        UserDefaults.standard.removeObject(forKey: "koPrep")
        XCTAssertTrue(KoPrep.on)                                                               // encendido por defecto
        let x = harmonicVoice(220, seconds: 1, rate: 48_000)
        let p = KoPrep.prepare(x, rate: 48_000)
        XCTAssertEqual(p.rate, 46_875); XCTAssertLessThan(abs(p.audio.count - Int(Double(x.count) * 46_875 / 48_000)), 3)
        XCTAssertEqual(KoPrep.prepare(p.audio, rate: 46_875).audio.count, p.audio.count)         // ya a 46 875 Hz: no se toca
        let quiet = x.map { $0 * 0.05 }, lv = KoPrep.level(quiet, rate: 46_875)
        XCTAssertGreaterThan(Level.levelDB(lv, rate: 46_875), Level.levelDB(quiet, rate: 46_875) + 6)
        KoPrep.on = false
        XCTAssertEqual(KoPrep.prepare(x, rate: 48_000).rate, 48_000); XCTAssertEqual(KoPrep.level(quiet, rate: 48_000), quiet)
    }

    // MARK: asistente Pistorius

    private func pNote(_ f: Double, _ dur: Double, cents: Double = 0, amp: Double = 0.3, rate: Int = 48_000) -> [Float] {
        let ff = f * pow(2, cents / 1200)
        return (0..<Int(dur * Double(rate))).map { i in
            let t = Double(i) / Double(rate), env = min(1, t / 0.005) * exp(-t * 1.2)
            var v = 0.0
            for h in 1...4 { v += sin(2 * Double.pi * ff * Double(h) * t) / Double(h) }
            return Float(amp * env * v)
        }
    }

    func testPistoriusMeasuresTuningAndPicksTheStableStretch() throws {
        let rate = 48_000
        let n = pNote(110, 2, cents: 30), t1 = try XCTUnwrap(Pistorius.estimateTuning(n, rate: rate))
        XCTAssertEqual(t1.mode, "nota"); XCTAssertEqual(t1.note, "La2"); XCTAssertEqual(t1.cents, 30, accuracy: 3)
        var ch = [Float](repeating: 0, count: rate * 3)
        for f in [220.0, 261.63, 329.63] { let s = pNote(f, 3, cents: 25, amp: 0.15); for i in ch.indices { ch[i] += s[i] } }
        let t2 = try XCTUnwrap(Pistorius.estimateTuning(ch, rate: rate))
        XCTAssertEqual(t2.mode, "acorde"); XCTAssertEqual(t2.cents, 25, accuracy: 5); XCTAssertGreaterThan(t2.confidence, 0.8)
        XCTAssertEqual(Pistorius.noteName(45), "La2"); XCTAssertEqual(Pistorius.noteName(69), "La4"); XCTAssertEqual(Pistorius.noteName(60), "Do4")
        var pad = [Float](repeating: 0, count: rate * 8), s: UInt32 = 9
        for i in pad.indices { let t = Double(i) / Double(rate); s = s &* 1664525 &+ 1013904223; pad[i] = Float(0.2 * sin(2 * Double.pi * 220 * t) + 0.15 * sin(2 * Double.pi * 277 * t) + 0.02 * (Double(s) / 4294967296 * 2 - 1)) }
        for i in 0..<4000 { pad[3 * rate + i] += Float(0.8 * sin(2 * Double.pi * 60 * Double(i) / Double(rate)) * exp(-Double(i) / 800)) }
        let w = Pistorius.stableWindow(pad, rate: rate, sec: 3)
        XCTAssertTrue(w.b <= 3 * rate || w.a >= Int(3.1 * Double(rate)))                          // no toma el golpe como parte de la textura
        let fixed = Pistorius.applyTuning(n, cents: t1.cents), t3 = try XCTUnwrap(Pistorius.estimateTuning(fixed, rate: rate))
        XCTAssertEqual(t3.cents, 0, accuracy: 5)
    }

    func testPistoriusRecipesAndGuidance() throws {
        let rate = 48_000
        let n = pNote(110, 2, cents: 30)
        var pad = [Float](repeating: 0, count: rate * 8), s: UInt32 = 9
        for i in pad.indices { let t = Double(i) / Double(rate); s = s &* 1664525 &+ 1013904223; pad[i] = Float(0.2 * sin(2 * Double.pi * 220 * t) + 0.15 * sin(2 * Double.pi * 277 * t) + 0.01 * (Double(s) / 4294967296 * 2 - 1)) }
        for g in Pistorius.goals {
            let r = Pistorius.run(goal: g.id, g.id == "pad" || g.id == "ambiente" ? pad : n, rate: rate, source: "musica", base: "disco")
            XCTAssertTrue(r.audio.allSatisfy { $0.isFinite }, g.id); XCTAssertFalse(r.notes.isEmpty, g.id); XCTAssertLessThanOrEqual(r.audio.map { abs($0) }.max() ?? 0, 1.0001, g.id)
        }
        let b = Pistorius.run(goal: "bajo", n, rate: rate, source: "instrumento", base: "b")
        XCTAssertTrue(b.name.contains("La2")); XCTAssertEqual(try XCTUnwrap(Pistorius.estimateTuning(b.audio, rate: rate)).cents, 0, accuracy: 6)
        let pr = Pistorius.run(goal: "pad", pad, rate: rate, source: "musica", base: "p")
        XCTAssertEqual(pr.kind, "textura"); XCTAssertLessThan(Creative.seamJump(pr.audio), 4); XCTAssertGreaterThan(Double(pr.audio.count) / Double(rate), 3)
        var seq = [Float](repeating: 0, count: rate * 4)
        for (f, t) in [(220.0, 0), (261.63, 1), (329.63, 2), (392.0, 3)] { let s = pNote(f, 1); for i in s.indices { seq[t * rate + i] = s[i] } }
        func adv(_ x: [Float], _ g: String) -> Pistorius.Advice { Pistorius.advise(x, rate: rate, Pistorius.analyze(x, rate: rate), goal: g) }
        XCTAssertEqual(adv(n, "nota").action, "cortar"); XCTAssertEqual(adv(seq, "nota").action, "chop"); XCTAssertEqual(adv(seq, "nota").chopMode, -2)
        XCTAssertEqual(adv(seq, "acorde").chopMode, -2); XCTAssertEqual(adv(pad, "pad").action, "cortar"); XCTAssertTrue(adv(pad, "pad").title.contains("sin chop"))
        XCTAssertEqual(adv(n, "golpe").action, "cortar"); XCTAssertEqual(adv(n, "limpiar").action, "cortar")
        XCTAssertTrue(adv(seq, "nota").refs.joined().contains("Wang")); XCTAssertTrue(adv(n, "nota").refs.joined().contains("Russ"))
        XCTAssertFalse(Pistorius.goalsFor("instrumento").isEmpty); XCTAssertEqual(Pistorius.goalsFor("instrumento").first?.id, "nota"); XCTAssertEqual(Pistorius.goalsFor("otro").count, Pistorius.goals.count)
    }

    private func ksString(_ f: Double, _ dur: Double, decay: Double = 0.9985, seed: UInt32 = 5, rate: Int = 46_875) -> [Float] {
        var s = seed
        func rnd() -> Float { s = s &* 1664525 &+ 1013904223; return Float(Double(s) / 4294967296) }
        let n = Int(dur * Double(rate)), N = Int((Double(rate) / f).rounded())
        var buf = (0..<N).map { _ in rnd() * 2 - 1 }, out = [Float](repeating: 0, count: n), p = 0
        for i in 0..<n { out[i] = buf[p] * 0.5; let q = (p + 1) % N; buf[p] = Float(decay) * 0.5 * (buf[p] + buf[q]); p = q }
        var y = [Float](repeating: 0, count: Int(0.1 * Double(rate)) + n)
        for i in 0..<n { y[Int(0.1 * Double(rate)) + i] = out[i] }
        for i in y.indices { y[i] += 0.002 * (rnd() * 2 - 1) }
        return y
    }

    func testPistoriusPluckedStringLoopHoldsTheNote() throws {
        let rate = 46_875
        let x = ksString(261.63 * pow(2, 22.0 / 1200), 3), r = Pistorius.run(goal: "cuerdaBucle", x, rate: rate, source: "cuerda", base: "ukelele")
        XCTAssertTrue(r.name.contains("Do4")); XCTAssertTrue(r.name.contains("cuerda")); let len = Double(r.audio.count) / Double(rate)
        XCTAssertGreaterThan(len, 5.5); XCTAssertLessThan(len, 6.6); XCTAssertTrue(r.audio.allSatisfy { $0.isFinite }); XCTAssertTrue(r.notes.contains { $0.hasPrefix("Afinado") })
        let tail = Array(r.audio[(rate * 3)...]), t = try XCTUnwrap(Pistorius.estimateTuning(tail, rate: rate))
        XCTAssertEqual(t.note, "Do4"); XCTAssertEqual(t.cents, 0, accuracy: 6)
        var lv: [Double] = []
        let w = Int(Double(rate) * 0.3)
        var s0 = rate * 2
        while s0 + w < r.audio.count - rate / 2 { var e = 0.0; for i in 0..<w { let v = Double(r.audio[s0 + i]); e += v * v }; lv.append(10 * log10(e / Double(w) + 1e-12)); s0 += w }
        XCTAssertLessThan((lv.max() ?? 0) - (lv.min() ?? 0), 1.5)                                  // el nivel del bucle no «respira»
        var jump: Float = 0
        for i in (rate * 2)..<(rate * 4) { jump = max(jump, abs(r.audio[i + 1] - r.audio[i])) }
        XCTAssertLessThan(jump, 0.06)                                                              // sin clics en el bucle
        let cyc = r.notes.first { $0.hasPrefix("Bucle de") } ?? ""
        XCTAssertTrue(cyc.contains("ciclos"))
        let short = Pistorius.run(goal: "cuerdaBucle", ksString(261.63, 0.6, decay: 0.99), rate: rate, source: "cuerda", base: "corta")
        XCTAssertTrue(short.notes.contains { $0.contains("se apaga muy rápido") }); XCTAssertLessThan(Double(short.audio.count) / Double(rate), 1.5)
        var ac = [Float](repeating: 0, count: rate * 3)
        for f in [220.0, 261.63, 329.63] { let sx = ksString(f, 3); for i in ac.indices { ac[i] += sx[i] * 0.4 } }
        let rc = Pistorius.run(goal: "cuerdaBucle", ac, rate: rate, source: "cuerda", base: "acorde")
        XCTAssertTrue(rc.notes.contains { $0.contains("No encontré una nota sola") })
        let adv = Pistorius.advise(ksString(261.63, 3), rate: rate, Pistorius.analyze(ksString(261.63, 3), rate: rate), goal: "cuerdaBucle")
        XCTAssertEqual(adv.action, "cortar"); XCTAssertTrue(adv.refs.joined().contains("número entero de ciclos"))
        XCTAssertEqual(Pistorius.goalsFor("cuerda").first?.id, "cuerdaBucle"); XCTAssertEqual(Pistorius.goalsFor("instrumento").prefix(2).map(\.id), ["nota", "cuerdaBucle"])
    }

    func testEveryFxHasADistinctIcon() {
        let symbols = Fx404.allOrder.map { Fx404.symbol($0) }
        XCTAssertEqual(symbols.count, 19); XCTAssertTrue(symbols.allSatisfy { !$0.isEmpty }); XCTAssertEqual(Set(symbols).count, symbols.count)
        XCTAssertFalse(Fx404.layerSymbol.isEmpty)
    }

    func testFxCatalogHas19EffectsWithPresetsAndDeterministicOutput() {
        let rate = 48_000, x = harmonicVoice(220, seconds: 1, rate: rate)
        XCTAssertEqual(Fx404.allOrder.count, 19)
        XCTAssertEqual(Set(Fx404.allOrder.map { Fx404.family($0) }), Set(Fx404.families))
        for id in Fx404.allOrder {
            let inf = Fx404.info(id)
            XCTAssertFalse(inf.presets.isEmpty, "\(id)"); XCTAssertFalse(inf.how.isEmpty, "\(id)")
            for pr in inf.presets { XCTAssertEqual(Fx404.params(id, pr.values).count, inf.params.count, "\(id)") }
        }
        for id in Fx404.allOrder where !Fx404.order.contains(id) {
            let a = Fx404.apply(id, x, rate: rate), b = Fx404.apply(id, x, rate: rate)
            XCTAssertTrue(a.allSatisfy { $0.isFinite }, "\(id)"); XCTAssertEqual(a, b, "\(id) no es determinista")
            XCTAssertLessThanOrEqual(a.map(abs).max() ?? 0, 1.0001, "\(id)")
        }
        XCTAssertEqual(Fx404.apply(.granular, x, rate: rate).count, x.count * 2)            // ×2 por defecto
        XCTAssertGreaterThan(Fx404.apply(.tapeecho, x, rate: rate).count, x.count); XCTAssertGreaterThan(Fx404.apply(.reverb, x, rate: rate).count, x.count)
        XCTAssertEqual(Fx404.apply(.crusher, x, rate: rate).count, x.count)
        let c = Fx404.params(.granular, ["size": 99999, "density": -4, "stretch": 9, "freeze": 1, "shape": .nan])
        XCTAssertEqual(c["size"], 300); XCTAssertEqual(c["density"], 4); XCTAssertEqual(c["stretch"], 1); XCTAssertEqual(c["freeze"], 1); XCTAssertEqual(c["shape"], 0)
    }

    func testGranularStretchPitchAndDryMix() {
        let rate = 48_000, x = harmonicVoice(220, seconds: 1, rate: rate)
        let base: Fx404.Params = ["balance": 100, "spray": 0, "jitter": 0, "reverse": 0, "stretch": 0, "freeze": 1, "position": 50, "size": 120, "density": 40]
        XCTAssertEqual(Fx404.apply(.granular, x, rate: rate, base.merging(["stretch": 2]) { $1 }).count, x.count * 4)
        let up = Fx404.apply(.granular, x, rate: rate, base.merging(["pitch": 12]) { $1 }), flat = Fx404.apply(.granular, x, rate: rate, base)
        let ratio = zcr(up) / zcr(flat)
        XCTAssertGreaterThan(ratio, 1.5); XCTAssertLessThan(ratio, 2.6)
        let level = rmsOf(flat) / rmsOf(x)
        XCTAssertGreaterThan(level, 0.6); XCTAssertLessThan(level, 1.5)
        let dry = Fx404.apply(.granular, x, rate: rate, ["balance": 0, "stretch": 0])
        XCTAssertEqual(zip(dry, x).map { abs($0 - $1) }.max() ?? 1, 0, accuracy: 1e-6)
    }

    func testDestroyEffectsDoWhatTheyClaim() {
        let rate = 48_000
        let sine: [Float] = (0..<(rate * 2)).map { Float(0.4 * sin(2 * Double.pi * 220 * Double($0) / Double(rate))) }
        let voice = harmonicVoice(220, seconds: 2, rate: rate)
        let cr = Fx404.apply(.crusher, voice, rate: rate, ["bits": 3, "rateDiv": 1, "balance": 100])
        XCTAssertLessThanOrEqual(Set(cr.prefix(20_000)).count, 8)
        let crh = Fx404.apply(.crusher, voice, rate: rate, ["bits": 16, "rateDiv": 10, "balance": 100])
        XCTAssertGreaterThan((1..<5000).filter { crh[$0] == crh[$0 - 1] }.count, 4000)
        let rm = Fx404.apply(.ringmod, sine, rate: rate, ["freq": 100, "shape": 0, "mix": 100])
        XCTAssertLessThan(mag(rm, 220, rate: rate), 0.02); XCTAssertGreaterThan(mag(rm, 120, rate: rate), 0.1); XCTAssertGreaterThan(mag(rm, 320, rate: rate), 0.1)
        let ds = Fx404.apply(.distortion, sine, rate: rate, ["drive": 90, "mode": 0, "tone": 90, "level": 100])
        XCTAssertGreaterThan(mag(ds, 660, rate: rate) / mag(ds, 220, rate: rate), 0.1)
        let mix: [Float] = (0..<voice.count).map { voice[$0] + Float(0.2 * sin(2 * Double.pi * 3000 * Double($0) / Double(rate))) }
        let lp = Fx404.apply(.filterdrive, mix, rate: rate, ["type": 0, "cutoff": 25, "resonance": 10, "drive": 0, "sweep": 0])
        XCTAssertLessThan(roughness(lp) / roughness(mix), 0.3)
    }

    func testEchoReverbAndRhythmEffects() {
        let rate = 48_000
        var imp = [Float](repeating: 0, count: rate); imp[0] = 0.8
        let e = Fx404.apply(.tapeecho, imp, rate: rate, ["time": 250, "feedback": 50, "tone": 100, "wow": 0, "mix": 100])
        func pico(_ a: [Float], _ lo: Int, _ hi: Int) -> Float { a[lo..<hi].map(abs).max() ?? 0 }
        let e1 = pico(e, 11_800, 12_200), e2 = pico(e, 23_600, 24_400)
        XCTAssertGreaterThan(e1, 0.2); XCTAssertGreaterThan(e2, 0.05); XCTAssertLessThan(e2, e1); XCTAssertLessThan(pico(e, 3000, 9000), 0.05)
        let x = harmonicVoice(220, seconds: 2, rate: rate)
        let rv = Fx404.apply(.reverb, x, rate: rate, ["size": 60, "damping": 40, "predelay": 0, "mix": 50])
        XCTAssertGreaterThan(rv.count - x.count, 48_000); XCTAssertGreaterThan(rmsOf(Array(rv[x.count...])) / rmsOf(Array(rv[0..<x.count])), 0.02)
        let sl = Fx404.apply(.slicer, x, rate: rate, ["bpm": 120, "division": 1, "pattern": 0, "depth": 100, "smooth": 0])
        XCTAssertGreaterThan(rmsOf(Array(sl[1000..<11_000])) / rmsOf(x), 0.7); XCTAssertLessThan(rmsOf(Array(sl[15_000..<23_000])) / rmsOf(x), 0.1)
        var seed: UInt64 = 12345
        let noise: [Float] = (0..<rate).map { _ in seed = seed &* 6364136223846793005 &+ 1442695040888963407; return Float(Double(seed >> 33) / Double(1 << 31) - 1) * 0.3 }
        let fl = Fx404.apply(.flanger, noise, rate: rate, ["rate": 0.05, "depth": 0, "manual": 3, "feedback": 0, "polarity": 0, "shape": 0, "mix": 50])
        XCTAssertLessThan(mag(fl, 167, rate: rate) * 2, mag(fl, 333, rate: rate))                    // muesca del peine a 1/(2·3 ms), pico al doble
        let ph = Fx404.apply(.phaser, x, rate: rate, ["rate": 0.4, "depth": 80, "center": 700, "stages": 2, "feedback": 40, "shape": 0, "mix": 50])
        XCTAssertTrue(zip(ph, x).contains { abs($0 - $1) > 0.01 }); XCTAssertEqual(ph.count, x.count)
        XCTAssertLessThan(rmsOf(Fx404.apply(.tremolo, x, rate: rate, ["rate": 4, "depth": 100, "shape": 0])) / rmsOf(x), 0.9)
        XCTAssertEqual(Fx404.apply(.stutter, x, rate: rate, ["bpm": 120, "division": 1, "chance": 0]).enumerated().filter { abs($0.element - x[$0.offset]) > 1e-6 }.count, 0)
        XCTAssertTrue(zip(Fx404.apply(.stutter, x, rate: rate, ["bpm": 120, "division": 1, "chance": 100]), x).contains { abs($0 - $1) > 1e-3 })
        let ts = Fx404.apply(.tapestop, x, rate: rate, ["where": 0, "time": 0.8, "depth": 100])
        XCTAssertEqual(ts.count, x.count); XCTAssertLessThan(zcr(Array(ts[(x.count - 9000)...])) / zcr(Array(ts[0..<9000])), 0.4)
    }

    func testChainOrderBypassLayerCapAndRandomVariations() {
        let rate = 48_000, x = harmonicVoice(220, seconds: 1, rate: rate)
        let a = FxSlot.make(.overdrive, ["drive": 90]), b = FxSlot.make(.filterdrive, ["type": 0, "cutoff": 20, "resonance": 40])
        let ab = FxChain.apply([a, b], x, rate: rate), ba = FxChain.apply([b, a], x, rate: rate)
        XCTAssertTrue(zip(ab, ba).contains { abs($0 - $1) > 1e-3 })                                          // el orden importa
        var off = a; off.bypass = true
        XCTAssertEqual(FxChain.apply([off, b], x, rate: rate), FxChain.apply([b], x, rate: rate))           // apagar = quitar
        let other: [Float] = (0..<4800).map { Float(0.3 * sin(2 * Double.pi * 1000 * Double($0) / Double(rate))) }
        let withLayer = FxChain.apply([.layer("o", name: "otro", gain: 100)], x, rate: rate, layers: ["o": (other, rate)])
        XCTAssertGreaterThan(mag(withLayer, 1000, rate: rate) - mag(x, 1000, rate: rate), 0.1)
        let big = FxChain.apply((0..<3).map { _ in FxSlot.make(.granular, ["stretch": 3, "size": 100, "density": 20]) }, x, rate: rate)
        XCTAssertLessThanOrEqual(Double(big.count) / Double(rate), 60.01)
        XCTAssertEqual(FxChain.clean((0..<12).map { _ in FxSlot.make(.crusher) } + [FxSlot(fx: "nada")]).count, 8)
        let d = FxChain.describe([a, .layer("o", name: "otro", gain: 50), { var z = b; z.bypass = true; return z }()])
        XCTAssertEqual(d.count, 2); XCTAssertTrue(d[0].contains("Overdrive")); XCTAssertTrue(d[1].contains("Mezcla con «otro»"))
        func sig(_ c: [FxSlot]) -> String { c.map { s in s.fx + "{" + s.params.keys.sorted().map { "\($0)=\(s.params[$0]!)" }.joined(separator: ",") + "}" }.joined(separator: ">") }
        XCTAssertEqual(sig(FxChain.randomChain(seed: 5, style: "sucio", intensity: 0.8)), sig(FxChain.randomChain(seed: 5, style: "sucio", intensity: 0.8)))       // determinista por semilla
        XCTAssertNotEqual(sig(FxChain.randomChain(seed: 5, style: "sucio", intensity: 0.8)), sig(FxChain.randomChain(seed: 6, style: "sucio", intensity: 0.8)))
        for st in FxChain.styles {
            for sd in UInt32(1)...UInt32(5) {
                for s in FxChain.randomChain(seed: sd, style: st.key, intensity: 1) {
                    XCTAssertTrue((st.pool ?? Fx404.allOrder).contains(s.effect!)); XCTAssertEqual(s.params, Fx404.params(s.effect!, s.params))
                }
            }
        }
        XCTAssertTrue(FxChain.randomChain(seed: 3, style: "ritmico", intensity: 0.5, bpm: 87).filter { $0.params["bpm"] != nil }.allSatisfy { $0.params["bpm"] == 87 })
        XCTAssertEqual(FxChain.presets.count, 5)
        for p in FxChain.presets { XCTAssertTrue(FxChain.apply(p.chain, x, rate: rate).allSatisfy { $0.isFinite }, p.name) }
    }

    // MARK: afinador en vivo
    func testTunerReadsNoteCentsAndNearestString() {
        let rate = 48_000
        func tone(_ f: Double, _ cents: Double) -> [Float] {
            (0..<Int(0.4 * Double(rate))).map { i in
                var v = 0.0
                for k in 1...4 { v += sin(2 * .pi * f * pow(2, cents / 1200) * Double(k) * Double(i) / Double(rate)) / Double(k) }
                return Float(0.3 * v)
            }
        }
        let a = Tuner.detect(tone(261.63, 20), rate: rate, preset: .ukelele)
        XCTAssertEqual(a?.note, "Do4"); XCTAssertEqual(a?.string, "Do4")
        XCTAssertEqual(a?.cents ?? 0, 20, accuracy: 3); XCTAssertEqual(a?.stringCents ?? 0, 20, accuracy: 3)
        let g = Tuner.detect(tone(82.41, 10), rate: rate, preset: .guitarra)
        XCTAssertEqual(g?.note, "Mi2"); XCTAssertEqual(g?.string, "Mi2")
        XCTAssertNil(Tuner.detect([Float](repeating: 0, count: rate), rate: rate))
        var sm = Tuner.Smoother()
        XCTAssertEqual(sm.push(a)?.title, "Do4")
        XCTAssertNotNil(sm.push(nil))                      // se mantiene un momento al callar
        XCTAssertNil(sm.push(nil, now: Date().addingTimeInterval(2)))
    }

    // MARK: restaurar (crujidos, zumbido, fade largo)
    func testRestoreRemovesClicksAndHumButLeavesCleanAudioAlone() {
        let rate = 46_875, n = rate * 8
        var sd: UInt32 = 3
        func rnd() -> Double { sd = sd &* 1664525 &+ 1013904223; return Double(sd) / 4294967296 }
        let pad: [Float] = (0..<n).map { i in
            let t = Double(i) / Double(rate)
            return Float(0.12 * (sin(2 * .pi * 220 * t) + 0.6 * sin(2 * .pi * 329.63 * t) + 0.4 * sin(2 * .pi * 441 * t)) + 0.002 * (rnd() * 2 - 1))
        }
        func err(_ a: [Float], _ b: [Float]) -> Double {
            var e = 0.0, s = 0.0
            for i in 0..<a.count { e += Double((a[i] - b[i]) * (a[i] - b[i])); s += Double(b[i] * b[i]) }
            return 10 * log10(e / s)
        }
        var d = pad
        var i = 0
        while i < n - 2 { let a = Float((rnd() < 0.5 ? -1 : 1) * (0.15 + rnd() * 0.5)); d[i] += a; d[i + 1] += a * 0.5; i += Int(Double(rate) * (0.05 + rnd() * 0.2)) }
        let r = Restore.declick(d, rate: rate)
        XCTAssertLessThan(err(r.audio, pad), err(d, pad) - 6)
        XCTAssertGreaterThan(r.clicks, 30)
        XCTAssertLessThan(Restore.clickRate(pad, rate: rate), 0.2)
        XCTAssertEqual(Restore.declick(pad, rate: rate).audio, pad)

        var h = pad
        for k in 0..<n {
            let t = Double(k) / Double(rate)
            h[k] += Float(0.03 * sin(2 * .pi * 60 * t) + 0.02 * sin(2 * .pi * 120 * t) + 0.01 * sin(2 * .pi * 180 * t))
        }
        let found = Restore.findHum(h, rate: rate)
        XCTAssertEqual(found?.hz, 60)
        XCTAssertLessThan(err(Restore.dehum(h, rate: rate, hum: found), pad), err(h, pad) - 15)
        XCTAssertNil(Restore.findHum(pad, rate: rate))
        let bass: [Float] = (0..<n).map { k in
            let t = Double(k) / Double(rate)
            return Float(0.2 * (sin(2 * .pi * 61.74 * t) + 0.5 * sin(2 * .pi * 123.5 * t) + 0.3 * sin(2 * .pi * 185.2 * t)))
        }
        XCTAssertNil(Restore.findHum(bass, rate: rate))

        let long = Materia.cut(pad, rate: rate, start: 0.1, end: 0.6, longFade: true)
        let short = Materia.cut(pad, rate: rate, start: 0.1, end: 0.6)
        func rms(_ a: [Float], _ s: Int, _ w: Int) -> Double { var e = 0.0; for k in s..<(s + w) { e += Double(a[k] * a[k]) }; return (e / Double(w)).squareRoot() }
        let w = rate / 10
        XCTAssertLessThan(rms(long, long.count - w, w), rms(long, rate, w) * 0.1)
        XCTAssertGreaterThan(rms(short, short.count - rate * 3 / 10, w), rms(short, rate, w) * 0.8)
        XCTAssertEqual(Materia.longFadeSec(2), 2.0 / 3, accuracy: 0.001)
    }

    // MARK: memoria de Pistorius
    func testPistoriusMemoryLearnsWhatYouChoose() {
        var m = PistoriusMemory.Model()
        let srcs = Pistorius.sources, goals = Pistorius.goalsFor("naturaleza")
        XCTAssertNil(PistoriusMemory.rankSources(srcs, m).top); XCTAssertNil(PistoriusMemory.rankGoals("naturaleza", goals, m).top); XCTAssertNil(PistoriusMemory.usualAction("pad", m))
        m = PistoriusMemory.record(source: "ambiente", goal: "pad", action: "cortar", in: m, persist: false)
        XCTAssertNil(PistoriusMemory.rankGoals("ambiente", Pistorius.goalsFor("ambiente"), m).top)          // con un solo ejemplo no reordena
        m = PistoriusMemory.record(source: "ambiente", goal: "pad", action: "chop", in: m, persist: false)
        m = PistoriusMemory.record(source: "ambiente", goal: "pad", action: "chop", in: m, persist: false)
        m = PistoriusMemory.record(source: "naturaleza", goal: "golpe", action: "cortar", in: m, persist: false)
        m = PistoriusMemory.record(source: "naturaleza", goal: "golpe", action: "cortar", in: m, persist: false)
        let rs = PistoriusMemory.rankSources(srcs, m), rg = PistoriusMemory.rankGoals("naturaleza", goals, m)
        XCTAssertEqual(rs.list.first?.id, "ambiente"); XCTAssertEqual(rs.top, "ambiente")
        XCTAssertEqual(rg.list.first?.id, "golpe"); XCTAssertEqual(rg.top, "golpe"); XCTAssertEqual(rg.list.count, goals.count)
        XCTAssertEqual(PistoriusMemory.usualAction("pad", m), "chop")
        XCTAssertTrue(PistoriusMemory.summary(m).contains("5 sonidos"))
    }

    // MARK: pulso, compás y tiempo fuerte
    private func drumLoop(bpm: Double, bars: Int, beatsPerBar: Int = 4, pickup: Double = 0, rate: Int = 46_875) -> [Float] {
        let beat = 60 / bpm
        var x = [Float](repeating: 0, count: Int((pickup + Double(bars * beatsPerBar) * beat + 0.5) * Double(rate)))
        var sd: UInt32 = 7
        func rnd() -> Float { sd = sd &* 1664525 &+ 1013904223; return Float(sd) / 4294967296 }
        func add(_ t: Double, _ kind: Int) {      // 0 bombo, 1 bombo suave, 2 caja, 3 platillo
            let s0 = Int(t * Double(rate)), len = Int(0.12 * Double(rate))
            var i = 0
            while i < len && s0 + i < x.count {
                let u = Double(i) / Double(rate)
                var v = 0.0
                if kind <= 1 { v = (kind == 0 ? 0.9 : 0.5) * sin(2 * .pi * (110 - 55 * min(1, u * 14)) * u) * exp(-u * 28) }
                else if kind == 2 { v = 0.5 * Double(rnd() * 2 - 1) * exp(-u * 30) + 0.25 * sin(2 * .pi * 190 * u) * exp(-u * 25) }
                else { v = 0.18 * Double(rnd() * 2 - 1) * exp(-u * 90) }
                x[s0 + i] += Float(v)
                i += 1
            }
        }
        for b in 0..<bars {
            for k in 0..<beatsPerBar {
                let t0 = pickup + Double(b * beatsPerBar + k) * beat
                if k == 0 { add(t0, 0) } else if beatsPerBar == 4 && k == 2 { add(t0, 1) }
                if k == 1 || (beatsPerBar == 4 && k == 3) { add(t0, 2) }
                add(t0, 3); add(t0 + beat / 2, 3)
            }
        }
        for i in x.indices { x[i] += 0.002 * (rnd() * 2 - 1) }
        return x
    }
    private func beatOffset(_ a: Beat.Analysis, pickup: Double) -> Double {
        let o = (a.firstDownbeat - pickup).truncatingRemainder(dividingBy: a.barSec)
        let m = o < 0 ? o + a.barSec : o
        return min(m, a.barSec - m)
    }

    func testBeatTrackingFindsTempoMeterAndDownbeat() throws {
        let rate = 46_875
        let a4 = try XCTUnwrap(Beat.analyze(drumLoop(bpm: 120, bars: 5, pickup: 0.21), rate: rate))
        XCTAssertEqual(a4.bpm / 120, 1, accuracy: 0.02); XCTAssertEqual(a4.meter, 4); XCTAssertLessThan(beatOffset(a4, pickup: 0.21), 0.045)
        let a3 = try XCTUnwrap(Beat.analyze(drumLoop(bpm: 110, bars: 6, beatsPerBar: 3), rate: rate))
        XCTAssertEqual(a3.bpm / 110, 1, accuracy: 0.02); XCTAssertEqual(a3.meter, 3); XCTAssertLessThan(beatOffset(a3, pickup: 0), 0.045)
        let pad: [Float] = (0..<(rate * 8)).map { i in let t = Double(i) / Double(rate); return Float(0.2 * sin(2 * .pi * 220 * t) + 0.1 * sin(2 * .pi * 330 * t)) }
        XCTAssertNil(Beat.analyze(pad, rate: rate))
    }

    func testSuggestedLoopStartsOnTheDownbeatAndLastsWholeBars() throws {
        let rate = 46_875, pickup = 0.37, bpm = 100.0
        let x = drumLoop(bpm: bpm, bars: 5, pickup: pickup)
        let s = try XCTUnwrap(StyleMemory.suggestLoop(x, rate: rate, bpm: nil, bpmConfidence: 0, StyleMemory.Model()))
        let bar = 4 * 60 / bpm, a = Double(s.a) / Double(rate)
        let o = (a - pickup).truncatingRemainder(dividingBy: bar), off = min(o < 0 ? o + bar : o, bar - (o < 0 ? o + bar : o))
        let bars = Double(s.b - s.a) / Double(rate) / bar
        XCTAssertLessThan(off, 0.05); XCTAssertLessThan(abs(bars - bars.rounded()), 0.01); XCTAssertTrue(s.why.contains("primer tiempo"))
        let d = Diagnostic.build(x, rate: rate, kind: "bateria", status: "crudo", bpmSaved: nil, selection: (a: 0, b: x.count))
        XCTAssertTrue(d.contains("\"compas\"") && d.contains("\"golpes\""))
    }

    func testKoRecipeSlicesWholeBarsAndFormatsTheCard() throws {
        let rate = 46_875, bpm = 100.0
        let x = drumLoop(bpm: bpm, bars: 5, pickup: 0.37)
        let p = KoRecipe.plan(x, rate: rate)
        XCTAssertTrue(p.rhythmic); XCTAssertEqual(p.mode, .equal)
        let bar = 4 * 60 / bpm, bars = p.regionLength / bar
        XCTAssertLessThan(abs(bars - bars.rounded()), 0.02)
        XCTAssertEqual(p.slices.count, KoRecipe.defaultSlices(totalBeats: (p.bars ?? 0) * 4))
        XCTAssertEqual(p.slices.first?.start ?? -1, p.regionStart, accuracy: 0.011)
        XCTAssertEqual(p.slices.last?.end ?? -1, p.regionEnd, accuracy: 0.011)
        XCTAssertEqual(KoRecipe.plan(x, rate: rate, slices: 6).slices.count, 6)
        let t = KoRecipe.text(p)
        XCTAssertTrue(t.contains("EQU") && t.contains("Trim") && t.contains("BAR"))
        let out = KoRecipe.trimmed(x, rate: rate, plan: p)
        XCTAssertEqual(Double(out.count) / Double(rate), p.regionLength, accuracy: 0.01)
        XCTAssertEqual(KoRecipe.defaultSlices(totalBeats: 16), 8)
        XCTAssertEqual(KoRecipe.sec(3.05), "3,05")
        XCTAssertEqual(KoRecipe.pad(1), "."); XCTAssertEqual(KoRecipe.pad(3), "ENTER"); XCTAssertEqual(KoRecipe.pad(12), "9")
        XCTAssertTrue(t.contains("Pad .: X"))
        XCTAssertEqual(p.pieces.map { $0.beats }, [1, 1, 2, 2]); XCTAssertEqual(p.sequence.count, 6)
        let beat = 60 / bpm
        for c in p.pieces { XCTAssertEqual(c.end - c.start, Double(c.beats) * beat, accuracy: 0.03) }
        XCTAssertTrue(t.contains("Reordenar") && t.contains("BPM equivale"))
        let ph = try XCTUnwrap(p.phrase); XCTAssertTrue([4, 8].contains(ph.beats))
        XCTAssertEqual(ph.end - ph.start, Double(ph.beats) * beat, accuracy: 0.03)
        XCTAssertGreaterThanOrEqual(p.hits.count, 3); XCTAssertTrue(t.contains("Frase larga") && t.contains("Golpes sueltos"))
        XCTAssertEqual(p.stabs.map { $0.beats }.sorted(), [1, 2, 2]); XCTAssertTrue(t.contains("Trozos sostenidos"))
        let st = p.stabs.sorted { $0.start < $1.start }
        for i in 1..<st.count { XCTAssertGreaterThanOrEqual(st[i].start - st[i - 1].start, 4 * beat - 0.05) }
    }
}
