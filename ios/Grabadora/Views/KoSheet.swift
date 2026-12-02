import SwiftUI

/// Ficha para el K.O. II: qué hacer con un sonido en bruto dentro del sampler (recorte, auto-chop, tiempo, tempo, efectos).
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
                        if !p.sliceOptions.isEmpty {
                            SectionLabel("Tajadas")
                            HStack { ForEach(p.sliceOptions, id: \.self) { n in Chip(title: "\(n)", selected: n == p.slices.count) { wanted = n; recompute() } } }
                        }
                        Text(KoRecipe.text(p)).font(Theme.font(13)).foregroundColor(Theme.text).textSelection(.enabled).card()
                        Button("Copiar ficha") { UIPasteboard.general.string = KoRecipe.text(p); message = "Ficha copiada" }.buttonStyle(AmberButton())
                        if p.bars != nil {
                            Button("Guardar copia en compases exactos") { saveTrimmed(p) }.buttonStyle(OutlineButton())
                        }
                        Button("Guardar la ficha en el comentario") { saveNote(p) }.buttonStyle(OutlineButton())
                        Text("Calculado con el audio de esta app; con música real puede equivocarse de tempo o compás. En cada corte, X es el inicio e Y el fin; revisa los valores al oído y afina con SHIFT.").font(Theme.font(11)).foregroundColor(Theme.muted)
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
