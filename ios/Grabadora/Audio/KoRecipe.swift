import Foundation

/// Ficha para el EP-133 K.O. II: cómo trabajar un sample en bruto dentro del aparato (recorte, auto-chop, tiempo, tempo, efectos).
/// Los pasos y rangos salen de la guía oficial (secciones Sample, Chop, Sound edit, Time y Tempo) y de las notas de OS 2.5:
///  · Auto-chop: modos Igual largo (EQU) y Ataque; − y + eligen cuántas tajadas; se reparten del pad de abajo a la izquierda al de arriba a la derecha.
///  · Chop: eliges el pad y las perillas fijan los puntos de ese corte: X = inicio, Y = fin (confirmado por el usuario con el aparato). Cada pad guarda su propio inicio y fin.
///  · Trim del sonido entero (SHIFT + SOUND): X = inicio; Y = largo según la guía. Con SHIFT las perillas afinan más fino.
///  · Time: X elige BPM, BAR o reversa; Y fija el tempo del sample (BPM) o su largo en compases (BAR).
///  · Tempo: perilla 60–180; escribiendo, 40–399 (con «.» se agregan decimales). Compás por patrón con MAIN + TEMPO.
///  · Grabar: hasta 20 s en estéreo y 40 s en mono. Frecuencia de grabación en ajustes: lo 26 250, mid 32 000, hi 46 875 Hz.
/// Lo que la guía no dice (unidades exactas de X/Y al afinar, lista completa de efectos) se marca como «por confirmar».
enum KoRecipe {
    enum Mode: String { case equal, attack, none }
    struct Slice: Equatable { let n: Int; let start: Double; let end: Double; let beats: Double? }
    /// Trozo de tiempos para reordenar (idea de «High Life»: 1 + 1 + 2 tiempos por compás, sacados de puntos distintos).
    struct Piece: Equatable { let name: String; let start: Double; let end: Double; let beats: Int }
    struct Plan {
        var duration = 0.0, bpm: Double?, bpmHalf: Double?, bpmDouble: Double?, meter: Int?, confidence = 0.0
        var regionStart = 0.0, regionEnd = 0.0, bars: Int?
        var mode = Mode.none, sliceOptions: [Int] = [], slices: [Slice] = []
        var live: [Double] = [], fx: [String] = [], notes: [String] = []
        var rhythmic = false
        var phrase: Piece?, hits: [Double] = [], stabs: [Piece] = [], pieces: [Piece] = [], sequence: [String] = [], liftBpm: Double?
        var regionLength: Double { regionEnd - regionStart }
    }

    nonisolated private static func r2(_ v: Double) -> Double { (v * 100).rounded() / 100 }
    nonisolated static func sec1(_ v: Double) -> String { String(format: "%.1f", v).replacingOccurrences(of: ".", with: ",") }
    /// Pads en el orden en que el auto-chop los llena (abajo-izquierda → arriba-derecha), según los diagramas de la guía.
    nonisolated static let padOrder = [".", "0", "ENTER", "1", "2", "3", "4", "5", "6", "7", "8", "9"]
    nonisolated static func pad(_ n: Int) -> String { n >= 1 && n <= padOrder.count ? padOrder[n - 1] : "\(n)" }
    nonisolated static func sec(_ v: Double) -> String { String(format: "%.2f", v).replacingOccurrences(of: ".", with: ",") }

    /// Número de tajadas por defecto: el divisor más grande (hasta 12, un grupo de pads) de los tiempos de la región.
    nonisolated static func defaultSlices(totalBeats: Int) -> Int {
        guard totalBeats > 0 else { return 8 }
        for n in stride(from: 12, through: 2, by: -1) where totalBeats % n == 0 { return n }
        return min(12, max(2, totalBeats))
    }

    nonisolated static func plan(_ x: [Float], rate: Int, slices wanted: Int? = nil) -> Plan {
        var p = Plan()
        let dur = Double(x.count) / Double(rate)
        p.duration = dur
        guard let f = StyleMemory.features(x, rate: rate) else { p.notes.append("No oigo un sonido claro: acerca el micrófono o sube el nivel."); p.regionEnd = dur; return p }
        let audibleStart = f.onsetMs / 1000, audibleEnd = max(audibleStart + 0.2, min(dur, f.endMs / 1000))
        p.regionStart = audibleStart; p.regionEnd = audibleEnd
        if dur > 20 { p.notes.append("Dura más de 20 s: en el K.O. II solo cabe en estéreo hasta 20 s; en mono llega a 40 s. Mejor grábalo en mono o recórtalo.") }
        let an = x.count > rate * 3 ? Beat.analyze(x, rate: rate) : nil
        let tempo = Beat.estimateTempo(x, rate: rate)
        if let t = tempo { p.bpm = t.bpm; p.bpmHalf = t.half; p.bpmDouble = t.double; p.meter = t.meter; p.confidence = t.confidence }
        if let a = an, a.confidence >= 0.5, a.kurt >= 40 {
            p.rhythmic = true
            let cands = Beat.barLoops(a, startSec: audibleStart, endSec: audibleEnd)
            if let c = cands.first {
                p.regionStart = c.a; p.regionEnd = c.b; p.bars = c.bars
                let totalBeats = c.bars * a.meter
                let n = wanted ?? defaultSlices(totalBeats: totalBeats)
                p.sliceOptions = [4, 6, 8, 12].filter { $0 != n } + [n]
                p.sliceOptions = Array(Set(p.sliceOptions)).sorted()
                p.mode = .equal
                let len = (c.b - c.a) / Double(n), beatsEach = Double(totalBeats) / Double(n)
                p.slices = (0..<n).map { i in Slice(n: i + 1, start: r2(c.a + Double(i) * len), end: r2(c.a + Double(i + 1) * len), beats: beatsEach) }
                p.live = a.beatTimes.filter { $0 >= c.a - 0.01 && $0 < c.b }.map { r2($0 - c.a) }
                p.notes.append("Recórtalo a \(c.bars) \(c.bars == 1 ? "compás" : "compases") exactos antes de chopear: así el modo «Igual largo» parte en tiempos justos (\(sec(beatsEach)) tiempos por tajada).")
            }
        }
        if p.mode == .none {
            // sin compás claro: ¿hay golpes sueltos? → modo Ataque
            let minGap = max(1, rate * 12 / 100)
            let on = Editing.transients(x, sensitivity: 0.5, minGapSamples: minGap, maxCount: 12).sorted()
            let times = on.map { Double($0) / Double(rate) }.filter { $0 >= audibleStart - 0.05 && $0 < audibleEnd }
            if times.count >= 3 && f.onsetsPerSec >= 0.8 {
                p.mode = .attack
                let n = min(12, wanted ?? times.count)
                p.sliceOptions = [4, 6, 8, 12].filter { $0 <= times.count }
                let use = Array(times.prefix(n))
                p.slices = use.enumerated().map { i, t in Slice(n: i + 1, start: r2(t), end: r2(i + 1 < use.count ? use[i + 1] : audibleEnd), beats: nil) }
                p.live = use.map { r2($0 - (use.first ?? 0)) }
                p.notes.append("Golpes sueltos sin compás claro: usa el modo «Ataque», que corta donde empieza cada golpe fuerte.")
            } else {
                p.notes.append("Suena más a textura o nota sostenida que a ritmo: casi no hace falta chopear. Recorta el inicio y el final y, si quieres pad, usa Envelope (X ataque largo, Y release largo).")
                let n = wanted ?? 4
                p.sliceOptions = [2, 4, 6, 8]
                let len = (audibleEnd - audibleStart) / Double(n)
                p.mode = .equal
                p.slices = (0..<n).map { i in Slice(n: i + 1, start: r2(audibleStart + Double(i) * len), end: r2(audibleStart + Double(i + 1) * len), beats: nil) }
            }
        }
        if p.rhythmic, let a = an {
            remix(&p, x, rate: rate, an: a)
            let on = Editing.transients(x, sensitivity: 0.5, minGapSamples: max(1, rate * 12 / 100), maxCount: 12).sorted().map { Double($0) / Double(rate) }
            p.hits = on.filter { $0 >= p.regionStart - 0.02 && $0 < p.regionEnd }.map { r2($0) }
        }
        // efectos: solo los que la guía nombra (reverb, delay, chorus, beat repeat)
        if p.rhythmic { p.fx = ["Beat repeat (FX + 1) para variar el loop en vivo", "Delay con envío bajo, solo en los golpes sueltos"] }
        else if f.decayMs > 600 || f.onsetsPerSec < 0.8 { p.fx = ["Reverb con envío medio: alarga la cola de la textura", "Chorus suave si es tonal"] }
        else { p.fx = ["Delay o reverb con envío bajo (perilla Y en MAIN)"] }
        if p.bpm != nil && !p.rhythmic { p.notes.append("El tempo es poco fiable porque no hay golpes claros: tómalo como orientación.") }
        return p
    }

    /// Reordenar: dos compases armados con trozos de 1 + 1 + 2 tiempos tomados de puntos distintos (técnica de «High Life», Daft Punk, según Loopcloud).
    /// Los trozos se eligen por energía y posición: es una sugerencia para probar, no una receta comprobada.
    nonisolated static func remix(_ p: inout Plan, _ x: [Float], rate: Int, an: Beat.Analysis) {
        guard an.meter == 4 else { return }
        var bt = an.beatTimes.filter { $0 >= p.regionStart - 0.01 && $0 < p.regionEnd - 0.01 }
        guard bt.count >= 8 else { return }
        bt.append(p.regionEnd)
        let nb = bt.count - 1
        func energy(_ i: Int, _ n: Int) -> Double {
            let a = max(0, Int(bt[i] * Double(rate))), b = min(x.count, Int(bt[min(i + n, nb)] * Double(rate)))
            guard b > a else { return 0 }
            var e = 0.0; for k in a..<b { e += Double(x[k] * x[k]) }
            return (e / Double(b - a)).squareRoot()
        }
        func best(_ idx: [Int], _ n: Int, avoid: [Int]) -> Int? {
            idx.filter { i in i + n <= nb && avoid.allSatisfy { abs($0 - i) >= 2 } }.max { energy($0, n) < energy($1, n) }
        }
        let all = Array(0..<nb)
        // trozos sostenidos (idea de «One More Time»): 3 fragmentos cortos de 2 + 2 + 1 tiempos, de las zonas más densas y separados ≥ 4 tiempos
        func far(_ n: Int, _ taken: [Int]) -> Int? {
            all.filter { i in i + n <= nb && taken.allSatisfy { abs($0 - i) >= 4 } }.max { energy($0, n) < energy($1, n) }
        }
        // frase larga (idea de «If You Leave Me Now»): un solo bloque continuo de 2 compases (o 1), en la zona más densa y desde un primer tiempo
        let pn = nb >= 16 ? 8 : 4
        if let f0 = all.filter({ $0 % 4 == 0 && $0 + pn <= nb }).max(by: { energy($0, pn) < energy($1, pn) }) {
            p.phrase = Piece(name: "F", start: r2(bt[f0]), end: r2(bt[f0 + pn]), beats: pn)
        }
        if let a1 = far(2, []), let a2 = far(2, [a1]), let a3 = far(1, [a1, a2]) {
            let ordered = [(a1, 2), (a2, 2), (a3, 1)].sorted { $0.0 < $1.0 }
            p.stabs = ordered.enumerated().map { k, t in Piece(name: String(UnicodeScalar(UInt8(65 + k))), start: r2(bt[t.0]), end: r2(bt[t.0 + t.1]), beats: t.1) }
        }
        guard let s1 = best(all.filter { $0 % 4 == 0 }, 1, avoid: []),
              let s2 = best(all.filter { $0 % 4 == 2 }, 1, avoid: [s1]) else { return }
        let half = nb / 2
        guard let s3 = best(all.filter { $0 % 4 == 0 && $0 < half }, 2, avoid: [s1, s2]),
              let s4 = best(all.filter { $0 % 4 == 0 && $0 >= half }, 2, avoid: [s1, s2, s3]) else { return }
        func piece(_ name: String, _ i: Int, _ n: Int) -> Piece { Piece(name: name, start: r2(bt[i]), end: r2(bt[i + n]), beats: n) }
        p.pieces = [piece("A", s1, 1), piece("B", s2, 1), piece("C", s3, 2), piece("D", s4, 2)]
        p.sequence = ["A", "B", "C", "A", "B", "D"]
        if let b = p.bpm { p.liftBpm = (b * pow(2, 3.0 / 12) * 10).rounded() / 10 }
    }

    /// La ficha como texto (para copiar o guardar en el comentario del sample).
    nonisolated static func text(_ p: Plan) -> String {
        var l: [String] = ["FICHA PARA EL K.O. II", "Duración: \(sec(p.duration)) s"]
        if let b = p.bpm {
            var t = "Tempo: \(String(format: "%.1f", b).replacingOccurrences(of: ".", with: ",")) BPM"
            if let m = p.meter { t += " · compás de \(m)" }
            if let h = p.bpmHalf { t += " (o \(Int(h.rounded())) si se siente más lento)" }
            l.append(t)
        }
        if p.bars != nil || p.regionLength > 0 {
            l.append("Recorte (SHIFT + SOUND → Trim): X inicio \(sec(p.regionStart)) s · Y largo \(sec(p.regionLength)) s (fin \(sec(p.regionEnd)) s)")
        }
        switch p.mode {
        case .equal: l.append("Auto-chop: SHIFT + SAMPLE, mantén un pad de grupo y elige EQU; − / + para \(p.slices.count) tajadas. Usa un grupo vacío: se reasignan los pads.")
        case .attack: l.append("Auto-chop: SHIFT + SAMPLE, mantén un pad de grupo y elige ATK (ataque); − / + para \(p.slices.count) tajadas.")
        case .none: break
        }
        if !p.slices.isEmpty { l.append("Puntos de cada corte (elige el pad y gira X para el inicio (IN) e Y para el fin (OUT); SHIFT + perilla para afinar). Los pads se llenan de abajo a la izquierda hacia arriba a la derecha (. · 0 · ENTER · 1 … 9):") }
        for s in p.slices { l.append("  Pad \(pad(s.n)): X \(sec(s.start)) · Y \(sec(s.end))" + (s.beats.map { " (\(sec($0)) tiempos)" } ?? "")) }
        if let b = p.bars { l.append("Time (SHIFT + SOUND → Time): BAR con Y = \(b) \(b == 1 ? "compás" : "compases"), o BPM con Y = \(Int((p.bpm ?? 0).rounded())).") }
        if let b = p.bpm { l.append("Tempo del proyecto: mantén TEMPO y escribe \(String(format: "%.1f", b).replacingOccurrences(of: ".", with: ",")) (con «.» para decimales).") }
        if let m = p.meter, m != 4 { l.append("Compás del patrón: \(m)/4 (MAIN + TEMPO).") }
        if let f = p.phrase {
            l.append("Frase larga (idea de «If You Leave Me Now»): un bloque continuo de \(f.beats) tiempos (\(f.beats / 4) \(f.beats == 4 ? "compás" : "compases")) de la zona más densa, para tocarlo de corrido en un pad. Pad \(pad(1)): X \(sec(f.start)) · Y \(sec(f.end))")
        }
        if !p.hits.isEmpty {
            l.append("Golpes sueltos (modo ataque, ATK en el auto-chop; idea de «Just The Way You Are»): ataques detectados en " + p.hits.map { sec($0) }.joined(separator: " · ") + " s")
        }
        if !p.stabs.isEmpty {
            l.append("Trozos sostenidos (idea de «One More Time»): 3 fragmentos cortos de las zonas más densas, de puntos distintos. Fija X e Y en cada pad y toca en otro orden:")
            for (i, c) in p.stabs.enumerated() { l.append("  Trozo \(c.name) (\(c.beats) \(c.beats == 1 ? "tiempo" : "tiempos")) en el pad \(pad(i + 1)): X \(sec(c.start)) · Y \(sec(c.end))") }
        }
        if !p.pieces.isEmpty {
            l.append("Reordenar (idea de «High Life»): arma 2 compases con trozos de puntos distintos. Asigna el mismo sample a pads de otro grupo y fija X (inicio) e Y (fin) en cada uno:")
            for (i, c) in p.pieces.enumerated() { l.append("  Trozo \(c.name) (\(c.beats) \(c.beats == 1 ? "tiempo" : "tiempos")) en el pad \(pad(i + 1)): X \(sec(c.start)) · Y \(sec(c.end))") }
            l.append("  Compás 1: " + p.sequence.prefix(3).joined(separator: " – ") + " · Compás 2: " + p.sequence.suffix(3).joined(separator: " – ") + " (un tiempo, un tiempo, dos tiempos). Prueba otros órdenes: es ensayo y error.")
            if let b = p.liftBpm { l.append("  Subir el tempo a \(String(format: "%.1f", b).replacingOccurrences(of: ".", with: ",")) BPM equivale a unos +3 semitonos si el tono sube con la velocidad (da un timbre más brillante, sobre todo en voces). Por confirmar si tu aparato conserva el tono al estirar.") }
        }
        if !p.live.isEmpty { l.append("Live chop (toca los pads en estos segundos): " + p.live.map { sec($0) }.joined(separator: " · ")) }
        if !p.fx.isEmpty { l.append("Efectos: " + p.fx.joined(separator: " · ")) }
        l.append(contentsOf: p.notes.map { "Nota: " + $0 })
        l.append("Por confirmar: que X e Y se muestren en segundos del sample original, como en tus ejemplos (0,50 y 0,95).")
        return l.joined(separator: "\n")
    }

    /// El audio recortado a la región (compases exactos), con fundidos cortos.
    nonisolated static func trimmed(_ x: [Float], rate: Int, plan p: Plan) -> [Float] {
        let a = max(0, Int(p.regionStart * Double(rate))), b = min(x.count, Int(p.regionEnd * Double(rate)))
        guard b - a > rate / 10 else { return x }
        return Harmonize.cosFade(Array(x[a..<b]), inSamples: rate * 3 / 1000, outSamples: rate * 8 / 1000)
    }
}
