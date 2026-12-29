// Desenha o widget em uma imagem, com dados de exemplo. Roda no Mac do GitHub.
import AppKit
import SwiftUI

@main struct Previa {
    @MainActor static func main() {
        let at = Calendar.current.date(from: DateComponents(year: 2027, month: 1, day: 5, hour: 9))!
        let day = PlannerDay(day: "2027-01-05", timed: [.init(time: "07:00", min: 60, text: "Já passou"), .init(time: "12:00", min: 60, text: "Academia"), .init(time: "17:30", min: 60, text: "Reunião com nome bem comprido para cortar")], tasks: ["Pagar a conta de luz", "Ler 20 páginas"], habits: 8, habitsDone: 3)
        let free = PlannerDay(day: "2027-01-05", timed: [], tasks: [], habits: 0, habitsDone: 0)
        let models = [DayView(date: at, day: day), DayView(date: at, day: free), DayView(date: at, day: nil)]
        func card(_ m: DayView, _ wide: Bool, _ s: ColorScheme) -> some View {
            WidgetFace(model: m, wide: wide).padding(16).frame(width: wide ? 338 : 158, height: 158).background(WidgetFace.paper(s)).clipShape(RoundedRectangle(cornerRadius: 22)).environment(\.colorScheme, s)
        }
        let sheet = VStack(alignment: .leading, spacing: 14) {
            HStack(spacing: 14) { card(models[0], false, .light); card(models[0], true, .light) }
            HStack(spacing: 14) { card(models[0], false, .dark); card(models[0], true, .dark) }
            HStack(spacing: 14) { card(models[1], false, .light); card(models[2], true, .light) }
        }.padding(14).background(Color.gray)
        let r = ImageRenderer(content: sheet); r.scale = 1.5
        let rep = NSBitmapImageRep(cgImage: r.cgImage!)
        try! rep.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: CommandLine.arguments[1]))
    }
}
