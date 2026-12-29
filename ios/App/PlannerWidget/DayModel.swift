import Foundation

struct Summary: Codable { let days: [PlannerDay] }

struct PlannerDay: Codable {
    struct Timed: Codable { let time: String; let min: Int; let text: String }
    let day: String
    let timed: [Timed]
    let tasks: [String]
    let habits: Int
    let habitsDone: Int

    var start: Date {
        let p = day.split(separator: "-").compactMap { Int($0) }
        guard p.count == 3 else { return .distantPast }
        return Calendar.current.date(from: DateComponents(year: p[0], month: p[1], day: p[2])) ?? .distantPast
    }
    func end(of item: Timed) -> Date {
        let p = item.time.split(separator: ":").compactMap { Int($0) }
        guard p.count == 2, let at = Calendar.current.date(bySettingHour: p[0], minute: p[1], second: 0, of: start) else { return start }
        return at.addingTimeInterval(Double(item.min) * 60)
    }
}

/// O que aparece em um instante: primeiro o que tem hora e ainda não acabou, depois as tarefas.
struct DayView {
    struct Row: Identifiable { let id: Int; let time: String?; let text: String }
    enum State { case ready, empty, noData }
    let date: Date
    let state: State
    let rows: [Row]
    let habits: Int
    let habitsDone: Int

    init(date: Date, day: PlannerDay?) {
        self.date = date
        guard let day else { state = .noData; rows = []; habits = 0; habitsDone = 0; return }
        let timed = day.timed.filter { day.end(of: $0) > date }.map { (Optional(DayView.short($0.time)), $0.text) }
        let all = timed + day.tasks.map { (nil, $0) }
        rows = all.enumerated().map { Row(id: $0.offset, time: $0.element.0, text: $0.element.1) }
        habits = day.habits; habitsDone = day.habitsDone
        state = rows.isEmpty ? .empty : .ready
    }
    static func short(_ time: String) -> String {
        let p = time.split(separator: ":")
        guard p.count == 2, let h = Int(p[0]) else { return time }
        return "\(h)h" + (p[1] == "00" ? "" : p[1])
    }
}
