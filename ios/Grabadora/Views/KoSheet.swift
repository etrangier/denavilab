import SwiftUI

/// Ficha para el K.O. II: qué hacer con un sonido en bruto dentro del sampler, en tarjetas con tablas.
struct KoSheet: View {
    let audio: [Float]
    let rate: Int
    var base = "grabación"
    var sample: Sample? = nil            // si viene de la biblioteca, la ficha se guarda en su comentario
    var origin = ""

    @EnvironmentObject var lib: LibraryStore
    @EnvironmentObject var state: AppState
    @Environment(\.dismiss) private var dismiss
    @State private var plan: KoRecipe.Plan?
    @State private var wanted: Int?
    @State private var message: String?

    var body: some View {
        ZStack {
            Theme.bg.ignoresSafeArea()
            ScrollView {
                VStack(alignment: .leading, spacing: 12) {
                    ScreenTitle(title: "Para el K.O. II", subtitle: "Cómo trabajar este sonido en el sampler")
                    if let p = plan {
                        summary(p)
                        if p.regionLength > 0 { trimCard(p) }
                        if !p.slices.isEmpty { chopCard(p) }
                        if p.bars != nil || p.bpm != nil { timeCard(p) }
                        if !p.pieces.isEmpty { remixCard(p) }
                        if !p.stabs.isEmpty { stabsCard(p) }
                        if p.phrase != nil { phraseCard(p) }
                        if !p.hits.isEmpty { hitsCard(p) }
                        if !p.live.isEmpty { liveCard(p) }
                        if !p.fx.isEmpty { fxCard(p) }
                        if !p.notes.isEmpty { notesCard(p) }
                        actions(p)
                    } else {
                        ProgressView("Analizando…").tint(Theme.amber)
                    }
                    if let m = message { Text(m).font(Theme.font(13)).foregroundColor(Theme.amber) }
                    TextLink(title: "Cerrar") { dismiss() }
                }.padding(16)
            }
        }
        .onAppear { recompute() }
    }

    // MARK: tarjetas

    private func summary(_ p: KoRecipe.Plan) -> some View {
        card(.wave, "El sonido") {
            row([("Duración", true), ("\(KoRecipe.sec(p.duration)) s", false)])
            if let b = p.bpm {
                row([("Tempo", true), ("\(KoRecipe.sec1(b)) BPM" + (p.bpmHalf.map { " · o \(Int($0.rounded()))" } ?? ""), false)])
                if let m = p.meter { row([("Compás", true), ("\(m)/4", false)]) }
            }
        }
    }

    private func trimCard(_ p: KoRecipe.Plan) -> some View {
        card(.scissors, "Recorte", hint: "SHIFT + SOUND → Trim") {
            row([("X inicio", true), ("\(KoRecipe.sec(p.regionStart)) s", false)])
            row([("Y largo", true), ("\(KoRecipe.sec(p.regionLength)) s (fin \(KoRecipe.sec(p.regionEnd)))", false)])
        }
    }

    private func chopCard(_ p: KoRecipe.Plan) -> some View {
        card(.pads, p.mode == .attack ? "Auto-chop · ataque" : "Auto-chop · igual largo", hint: "SHIFT + SAMPLE → grupo → − / +") {
            if !p.sliceOptions.isEmpty {
                HStack { ForEach(p.sliceOptions, id: \.self) { n in Chip(title: "\(n)", selected: n == p.slices.count) { wanted = n; recompute() } } }
            }
            tableHeader(["Pad", "X inicio", "Y fin", "Tiempos"])
            ForEach(p.slices, id: \.n) { s in
                tableRow([KoRecipe.pad(s.n), KoRecipe.sec(s.start), KoRecipe.sec(s.end), s.beats.map { KoRecipe.sec($0) } ?? "–"], badge: true)
            }
            Text("Los pads se llenan de abajo a la izquierda hacia arriba a la derecha. Usa un grupo vacío: se reasignan los pads. En cada pad, X es el inicio (IN) e Y el fin (OUT); con SHIFT las perillas afinan.").font(Theme.font(11)).foregroundColor(Theme.muted)
        }
    }

    private func timeCard(_ p: KoRecipe.Plan) -> some View {
        card(.clock, "Tiempo y tempo", hint: "SHIFT + SOUND → Time") {
            if let b = p.bars { row([("Time · BAR", true), ("Y = \(b) \(b == 1 ? "compás" : "compases")", false)]) }
            if let b = p.bpm {
                row([("Time · BPM", true), ("Y = \(Int(b.rounded()))", false)])
                row([("Proyecto", true), ("TEMPO → \(KoRecipe.sec1(b))", false)])
            }
            if let m = p.meter, m != 4 { row([("Compás del patrón", true), ("\(m)/4", false)]) }
        }
    }

    private func remixCard(_ p: KoRecipe.Plan) -> some View {
        card(.shuffle, "Reordenar", hint: "idea de «High Life»") {
            tableHeader(["Trozo", "Pad", "X inicio", "Y fin", "Tiempos"])
            ForEach(Array(p.pieces.enumerated()), id: \.offset) { i, c in
                tableRow([c.name, KoRecipe.pad(i + 1), KoRecipe.sec(c.start), KoRecipe.sec(c.end), "\(c.beats)"], badge: false)
            }
            HStack(spacing: 6) {
                ForEach(Array(p.sequence.enumerated()), id: \.offset) { i, n in
                    if i == 3 { Text("|").foregroundColor(Theme.muted) }
                    Text(n).font(Theme.font(15, weight: .bold)).foregroundColor(Theme.ink).frame(width: 30, height: 30).background(Theme.amber).clipShape(Circle())
                }
            }
            Text("Compás 1 y compás 2: un tiempo, un tiempo, dos tiempos. Asigna el mismo sample a pads de otro grupo y fija X e Y en cada uno; prueba otros órdenes.").font(Theme.font(11)).foregroundColor(Theme.muted)
            if let b = p.liftBpm {
                Text("Subir el tempo a \(KoRecipe.sec1(b)) BPM equivale a unos +3 semitonos si el tono sube con la velocidad. Por confirmar si tu aparato conserva el tono al estirar.").font(Theme.font(11)).foregroundColor(Theme.muted)
            }
        }
    }

    private func stabsCard(_ p: KoRecipe.Plan) -> some View {
        card(.spark, "Trozos sostenidos", hint: "idea de «One More Time»") {
            tableHeader(["Trozo", "Pad", "X inicio", "Y fin", "Tiempos"])
            ForEach(Array(p.stabs.enumerated()), id: \.offset) { i, c in
                tableRow([c.name, KoRecipe.pad(i + 1), KoRecipe.sec(c.start), KoRecipe.sec(c.end), "\(c.beats)"], badge: false)
            }
            Text("Tres fragmentos cortos de las zonas más densas y sostenidas, de puntos distintos, que se tocan en otro orden. Es una lectura de un gráfico del desglose, no una receta confirmada.").font(Theme.font(11)).foregroundColor(Theme.muted)
        }
    }

    private func phraseCard(_ p: KoRecipe.Plan) -> some View {
        card(.wave, "Frase larga", hint: "idea de «If You Leave Me Now»") {
            if let f = p.phrase {
                tableHeader(["Pad", "X inicio", "Y fin", "Tiempos"])
                tableRow([KoRecipe.pad(1), KoRecipe.sec(f.start), KoRecipe.sec(f.end), "\(f.beats)"], badge: true)
                Text("Un solo bloque continuo de la zona más densa, empezando en un primer tiempo, para tocarlo de corrido en un pad. El largo (\(f.beats / 4) \(f.beats == 4 ? "compás" : "compases")) es una elección mía, no confirmada.").font(Theme.font(11)).foregroundColor(Theme.muted)
            }
        }
    }

    private func hitsCard(_ p: KoRecipe.Plan) -> some View {
        card(.knob, "Golpes sueltos", hint: "modo ataque (ATK) · idea de «Just The Way You Are»") {
            Text(p.hits.map { KoRecipe.sec($0) }.joined(separator: " · ") + " s").font(Theme.font(13)).foregroundColor(Theme.text)
            Text("Ataques detectados, por si prefieres cortar golpe a golpe en vez de por tiempos. Compáralos con los cortes que arma el aparato.").font(Theme.font(11)).foregroundColor(Theme.muted)
        }
    }

    private func liveCard(_ p: KoRecipe.Plan) -> some View {
        card(.knob, "Live chop", hint: "toca los pads en estos segundos") {
            Text(p.live.map { KoRecipe.sec($0) }.joined(separator: " · ")).font(Theme.font(13)).foregroundColor(Theme.text)
        }
    }

    private func fxCard(_ p: KoRecipe.Plan) -> some View {
        card(.spark, "Efectos") { ForEach(p.fx, id: \.self) { Text("• " + $0).font(Theme.font(13)).foregroundColor(Theme.text) } }
    }

    private func notesCard(_ p: KoRecipe.Plan) -> some View {
        card(.pencil, "Notas") { ForEach(p.notes, id: \.self) { Text($0).font(Theme.font(13)).foregroundColor(Theme.text) } }
    }

    private func actions(_ p: KoRecipe.Plan) -> some View {
        VStack(spacing: 8) {
            Button("Copiar ficha") { UIPasteboard.general.string = KoRecipe.text(p); message = "Ficha copiada" }.buttonStyle(AmberButton())
            if p.bars != nil { Button("Guardar copia en compases exactos") { saveTrimmed(p) }.buttonStyle(OutlineButton()) }
            Button("Guardar la ficha en el comentario") { saveNote(p) }.buttonStyle(OutlineButton())
            Text("Calculado con el audio de esta app; con música real puede equivocarse de tempo o compás. Revisa los valores al oído.").font(Theme.font(11)).foregroundColor(Theme.muted)
        }
    }

    // MARK: piezas de diseño

    private func card<C: View>(_ icon: DoodleKind, _ title: String, hint: String? = nil, @ViewBuilder _ content: () -> C) -> some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack(spacing: 10) {
                DoodleIcon(kind: icon)
                VStack(alignment: .leading, spacing: 1) {
                    Text(title).font(Theme.font(17, weight: .bold)).foregroundColor(Theme.text)
                    if let h = hint { Text(h).font(Theme.font(11)).foregroundColor(Theme.muted) }
                }
            }
            content()
        }.card()
    }

    private func row(_ cells: [(String, Bool)]) -> some View {
        HStack(alignment: .firstTextBaseline) {
            ForEach(Array(cells.enumerated()), id: \.offset) { _, c in
                Text(c.0).font(Theme.font(14, weight: c.1 ? .medium : .regular)).foregroundColor(c.1 ? Theme.muted : Theme.text)
                    .frame(maxWidth: .infinity, alignment: .leading)
            }
        }
    }

    private func tableHeader(_ cols: [String]) -> some View {
        HStack { ForEach(Array(cols.enumerated()), id: \.offset) { _, c in
            Text(c.uppercased()).font(Theme.font(10, weight: .medium)).foregroundColor(Theme.muted).tracking(0.6).frame(maxWidth: .infinity, alignment: .leading)
        } }
    }

    private func tableRow(_ cols: [String], badge: Bool) -> some View {
        HStack {
            ForEach(Array(cols.enumerated()), id: \.offset) { i, c in
                Group {
                    if i == 0 && badge { Text(c).font(Theme.font(13, weight: .bold)).foregroundColor(Theme.amber).padding(.horizontal, 8).frame(minWidth: 30, minHeight: 26).overlay(RoundedRectangle(cornerRadius: 8).stroke(Theme.amber, lineWidth: 1.3)) }
                    else { Text(c).font(Theme.font(14, weight: i == 0 ? .bold : .regular)).foregroundColor(Theme.text).monospacedDigit() }
                }.frame(maxWidth: .infinity, alignment: .leading)
            }
        }.padding(.vertical, 3).overlay(Rectangle().fill(Theme.line).frame(height: 0.5), alignment: .bottom)
    }

    // MARK: lógica

    private func recompute() {
        let a = audio, r = rate, w = wanted
        Task.detached(priority: .userInitiated) {
            let p = KoRecipe.plan(a, rate: r, slices: w)
            await MainActor.run { plan = p }
        }
    }

    private func saveNote(_ p: KoRecipe.Plan) {
        let note = KoRecipe.text(p)
        if var s = sample { s.comment = note; lib.update(s); message = "Guardada en el comentario" }
        else if var s = lib.add(name: base + " · ficha K.O. II", audio: audio, sampleRate: rate) {
            s.comment = note; s.origin = origin; s.folder = LibraryStore.unsorted; lib.update(s); message = "Guardado en la biblioteca con la ficha"
        } else { message = "No se pudo guardar (¿poco espacio?)" }
    }

    private func saveTrimmed(_ p: KoRecipe.Plan) {
        let out = KoRecipe.trimmed(audio, rate: rate, plan: p)
        guard var s = lib.add(name: base + " · \(p.bars ?? 0) compases", audio: out, sampleRate: rate) else { message = "No se pudo guardar (¿poco espacio?)"; return }
        s.origin = origin; s.folder = sample?.folder ?? LibraryStore.unsorted; s.subfolder = sample?.subfolder
        s.bpm = p.bpm; s.comment = KoRecipe.text(KoRecipe.plan(out, rate: rate, slices: wanted)); lib.update(s)
        message = "Copia guardada: \(KoRecipe.sec(Double(out.count) / Double(rate))) s"
    }
}
