import SwiftUI

/// Dibujos «a mano» para las fichas: trazos con un temblor suave y un segundo trazo fantasma, como lápiz sobre papel.
enum DoodleKind { case wave, scissors, metronome, clock, shuffle, spark, pads, pencil, knob }

struct DoodleShape: Shape {
    let kind: DoodleKind
    var seed = 0.0

    private static func circle(_ cx: Double, _ cy: Double, _ r: Double) -> [CGPoint] {
        (0...16).map { i in
            let a = -0.4 + Double(i) / 16 * (2 * .pi + 0.55)
            let k = 1 + 0.04 * sin(Double(i) * 1.9)
            return CGPoint(x: cx + r * k * cos(a), y: cy + r * k * sin(a))
        }
    }
    private static func pt(_ x: Double, _ y: Double) -> CGPoint { CGPoint(x: x, y: y) }

    private var strokes: [[CGPoint]] {
        let p = DoodleShape.pt
        switch kind {
        case .wave:
            return [[p(0.04, 0.5), p(0.17, 0.46), p(0.27, 0.2), p(0.37, 0.8), p(0.49, 0.1), p(0.6, 0.9), p(0.7, 0.34), p(0.8, 0.62), p(0.96, 0.5)]]
        case .scissors:
            return [[p(0.3, 0.72), p(0.86, 0.1)], [p(0.62, 0.74), p(0.12, 0.1)],
                    DoodleShape.circle(0.27, 0.83, 0.1), DoodleShape.circle(0.66, 0.86, 0.1)]
        case .metronome:
            return [[p(0.28, 0.9), p(0.4, 0.1), p(0.6, 0.12), p(0.72, 0.9), p(0.27, 0.91)], [p(0.5, 0.78), p(0.68, 0.24)], [p(0.4, 0.58), p(0.6, 0.6)]]
        case .clock:
            return [DoodleShape.circle(0.5, 0.5, 0.4), [p(0.5, 0.5), p(0.49, 0.24)], [p(0.5, 0.5), p(0.69, 0.6)]]
        case .shuffle:
            return [[p(0.06, 0.3), p(0.38, 0.31), p(0.62, 0.7), p(0.9, 0.7)], [p(0.06, 0.72), p(0.38, 0.7), p(0.62, 0.3), p(0.9, 0.3)],
                    [p(0.76, 0.58), p(0.91, 0.7), p(0.77, 0.82)], [p(0.76, 0.18), p(0.91, 0.3), p(0.77, 0.42)]]
        case .spark:
            return [[p(0.5, 0.04), p(0.58, 0.42), p(0.96, 0.5), p(0.58, 0.59), p(0.5, 0.96), p(0.42, 0.58), p(0.04, 0.5), p(0.42, 0.42), p(0.5, 0.05)],
                    [p(0.82, 0.08), p(0.84, 0.2)], [p(0.78, 0.14), p(0.9, 0.14)]]
        case .pads:
            func sq(_ x: Double, _ y: Double) -> [CGPoint] { [p(x, y), p(x + 0.3, y + 0.01), p(x + 0.31, y + 0.3), p(x - 0.01, y + 0.29), p(x, y - 0.01)] }
            return [sq(0.08, 0.08), sq(0.55, 0.07), sq(0.07, 0.56), sq(0.56, 0.55)]
        case .pencil:
            return [[p(0.14, 0.88), p(0.2, 0.66), p(0.74, 0.1), p(0.9, 0.26), p(0.34, 0.82), p(0.14, 0.88)], [p(0.62, 0.22), p(0.78, 0.38)], [p(0.2, 0.66), p(0.34, 0.82)]]
        case .knob:
            return [DoodleShape.circle(0.5, 0.5, 0.38), [p(0.5, 0.5), p(0.72, 0.25)], [p(0.2, 0.9), p(0.8, 0.92)]]
        }
    }

    func path(in rect: CGRect) -> Path {
        var path = Path()
        for (si, s) in strokes.enumerated() where s.count > 1 {
            let pts = s.map { q -> CGPoint in
                let jx = 0.014 * sin(seed + Double(si) * 2.3 + q.y * 9), jy = 0.014 * cos(seed + Double(si) * 1.7 + q.x * 9)
                return CGPoint(x: rect.minX + (q.x + jx) * rect.width, y: rect.minY + (q.y + jy) * rect.height)
            }
            path.move(to: pts[0])
            for i in 1..<(pts.count - 1) {
                let mid = CGPoint(x: (pts[i].x + pts[i + 1].x) / 2, y: (pts[i].y + pts[i + 1].y) / 2)
                path.addQuadCurve(to: mid, control: pts[i])
            }
            path.addLine(to: pts[pts.count - 1])
        }
        return path
    }
}

struct DoodleIcon: View {
    let kind: DoodleKind
    var size: CGFloat = 30
    var color: Color = Theme.amber
    var body: some View {
        ZStack {
            DoodleShape(kind: kind, seed: 2.1).stroke(color.opacity(0.35), style: StrokeStyle(lineWidth: 1.4, lineCap: .round, lineJoin: .round)).offset(x: 0.8, y: 0.8)
            DoodleShape(kind: kind, seed: 0).stroke(color, style: StrokeStyle(lineWidth: 2.2, lineCap: .round, lineJoin: .round))
        }.frame(width: size, height: size)
    }
}
