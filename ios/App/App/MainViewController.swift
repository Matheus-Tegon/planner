import Capacitor
import UIKit
import WidgetKit

class MainViewController: CAPBridgeViewController {
    override func capacitorDidLoad() { bridge?.registerPluginInstance(PlannerWidgetPlugin()) }
}

/// Recebe o resumo dos próximos dias e pede para o widget se redesenhar.
@objc(PlannerWidgetPlugin)
class PlannerWidgetPlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "PlannerWidgetPlugin"
    let jsName = "PlannerWidget"
    let pluginMethods: [CAPPluginMethod] = [CAPPluginMethod(name: "update", returnType: CAPPluginReturnPromise)]

    @objc func update(_ call: CAPPluginCall) {
        guard let json = call.getString("json") else { return call.reject("Falta o resumo") }
        let shared = SharedStore.write(Data(json.utf8))
        WidgetCenter.shared.reloadAllTimelines()
        call.resolve(["status": shared ? "ok" : "sem-acesso"])
    }
}
