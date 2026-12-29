import SwiftUI

/// O desenho do widget, sem depender do WidgetKit, para dar para gerar uma imagem de conferência.
struct WidgetFace: View {
    let model: DayView
    let wide: Bool
    @Environment(\.colorScheme) private var scheme

    private func tone(_ light: UInt32, _ dark: UInt32) -> Color {
        let v = scheme == .dark ? dark : light
        return Color(red: Double(v >> 16 & 255) / 255, green: Double(v >> 8 & 255) / 255, blue: Double(v & 255) / 255)
    }
    private var ink: Color { tone(0x2A211C, 0xF0ECE6) }
    private var soft: Color { tone(0x655A53, 0xB3ACA4) }
    private var teal: Color { tone(0x17706B, 0x5CC0B8) }
    private var clay: Color { tone(0xB04A26, 0xEE8F6B) }
    static func paper(_ scheme: ColorScheme) -> Color { scheme == .dark ? Color(red: 0.098, green: 0.114, blue: 0.11) : .white }

    private var weekday: String { model.date.formatted(.dateTime.weekday(.wide).locale(Locale(identifier: "pt_BR"))).components(separatedBy: "-")[0] }
    private var number: String { model.date.formatted(.dateTime.day().locale(Locale(identifier: "pt_BR"))) }

    var body: some View {
        Group {
            if wide {
                HStack(alignment: .top, spacing: 18) {
                    VStack(alignment: .leading, spacing: 0) { heading; Spacer(minLength: 4); habits }.frame(width: 92, alignment: .leading)
                    list(3).frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
                }
            } else {
                VStack(alignment: .leading, spacing: 0) {
                    HStack(alignment: .top) { heading; Spacer(minLength: 0); habits }
                    Spacer(minLength: 6)
                    list(2)
                }
            }
        }
        .foregroundStyle(ink)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }

    private var heading: some View {
        VStack(alignment: .leading, spacing: -2) {
            Text(weekday).font(.system(size: 13, weight: .semibold)).foregroundStyle(teal)
            Text(number).font(.system(size: 36, weight: .heavy)).monospacedDigit()
        }
    }
    @ViewBuilder private var habits: some View {
        if model.habits > 0 {
            VStack(alignment: wide ? .leading : .trailing, spacing: 1) {
                Text("\(model.habitsDone)/\(model.habits)").font(.system(size: 15, weight: .bold)).monospacedDigit().foregroundStyle(clay)
                Text("hábitos").font(.system(size: 11, weight: .medium)).foregroundStyle(soft)
            }
        }
    }
    @ViewBuilder private func list(_ limit: Int) -> some View {
        switch model.state {
        case .noData: note("Abra o Planner para mostrar seu dia aqui.")
        case .empty: note("Nada marcado para o resto do dia.")
        case .ready:
            VStack(alignment: .leading, spacing: wide ? 7 : 6) {
                ForEach(model.rows.prefix(limit)) { row in
                    HStack(alignment: .top, spacing: 7) {
                        RoundedRectangle(cornerRadius: 1.5).fill(row.time == nil ? clay : teal).frame(width: 3)
                        VStack(alignment: .leading, spacing: 0) {
                            Text(row.text).font(.system(size: 13, weight: .semibold)).lineLimit(1)
                            Text(row.time ?? "tarefa").font(.system(size: 11)).foregroundStyle(soft)
                        }
                    }.fixedSize(horizontal: false, vertical: true)
                }
                if wide, model.rows.count > limit { Text("mais \(model.rows.count - limit)").font(.system(size: 11, weight: .medium)).foregroundStyle(soft) }
            }
        }
    }
    private func note(_ text: String) -> some View { Text(text).font(.system(size: 13)).foregroundStyle(soft).fixedSize(horizontal: false, vertical: true) }
}
