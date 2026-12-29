import SwiftUI
import WidgetKit

struct DayEntry: TimelineEntry { let date: Date; let model: DayView }

struct DayProvider: TimelineProvider {
    private func days() -> [PlannerDay] {
        guard let data = SharedStore.read(), let summary = try? JSONDecoder().decode(Summary.self, from: data) else { return [] }
        return summary.days
    }
    private func entry(_ date: Date, _ days: [PlannerDay]) -> DayEntry {
        DayEntry(date: date, model: DayView(date: date, day: days.first { Calendar.current.isDate($0.start, inSameDayAs: date) }))
    }
    private static let sample = DayView(date: .now, day: PlannerDay(day: "2000-01-01", timed: [], tasks: ["Ler 20 páginas", "Caminhar 30 min"], habits: 5, habitsDone: 2))

    func placeholder(in context: Context) -> DayEntry { DayEntry(date: .now, model: Self.sample) }
    func getSnapshot(in context: Context, completion: @escaping (DayEntry) -> Void) {
        let now = entry(.now, days())
        completion(context.isPreview && now.model.state == .noData ? placeholder(in: context) : now)
    }
    func getTimeline(in context: Context, completion: @escaping (Timeline<DayEntry>) -> Void) {
        let now = Date(), all = days()
        // Muda à meia-noite e quando cada compromisso termina, sem precisar abrir o app.
        var moments: Set<Date> = [now]
        for day in all.prefix(4) {
            moments.insert(day.start)
            day.timed.forEach { moments.insert(day.end(of: $0)) }
        }
        let entries = moments.filter { $0 >= now }.sorted().map { entry($0, all) }
        let midnight = Calendar.current.startOfDay(for: now.addingTimeInterval(86_400))
        completion(Timeline(entries: entries, policy: .after(midnight)))
    }
}

struct PlannerDayView: View {
    let entry: DayEntry
    @Environment(\.widgetFamily) private var family
    @Environment(\.colorScheme) private var scheme
    var body: some View {
        WidgetFace(model: entry.model, wide: family == .systemMedium)
            .containerBackground(for: .widget) { WidgetFace.paper(scheme) }
    }
}

@main
struct PlannerWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "PlannerDay", provider: DayProvider()) { PlannerDayView(entry: $0) }
            .configurationDisplayName("Meu dia")
            .description("O que vem agora, suas tarefas e os hábitos de hoje.")
            .supportedFamilies([.systemSmall, .systemMedium])
    }
}
