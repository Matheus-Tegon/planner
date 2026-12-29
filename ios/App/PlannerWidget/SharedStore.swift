import Foundation
import Security

/// Onde o app deixa o resumo e o widget lê.
/// 1. App Group, quando a instalação permite. 2. Chaveiro compartilhado, como segunda via.
/// Quem instala com conta gratuita recebe nomes trocados, por isso eles são lidos da própria assinatura.
enum SharedStore {
    private static let defaultGroup = "group.br.tegon.planner2027"
    private static let service = "br.tegon.planner2027.widget"
    private static let file = "widget.json"

    private static let entitlements: [String: Any] = {
        guard let url = Bundle.main.url(forResource: "embedded", withExtension: "mobileprovision"),
              let data = try? Data(contentsOf: url),
              let start = data.range(of: Data("<?xml".utf8)),
              let end = data.range(of: Data("</plist>".utf8), in: start.lowerBound..<data.endIndex),
              let plist = try? PropertyListSerialization.propertyList(from: data.subdata(in: start.lowerBound..<end.upperBound), format: nil) as? [String: Any]
        else { return [:] }
        return plist["Entitlements"] as? [String: Any] ?? [:]
    }()

    private static let container: URL? = {
        let renamed = Bundle.main.object(forInfoDictionaryKey: "ALTAppGroups") as? [String] ?? []
        let granted = entitlements["com.apple.security.application-groups"] as? [String] ?? []
        for group in renamed + granted + [defaultGroup] {
            if let url = FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: group) { return url }
        }
        return nil
    }()

    private static var query: [String: Any] {
        [kSecClass as String: kSecClassGenericPassword, kSecAttrService as String: service, kSecAttrAccount as String: "resumo"]
    }

    /// Grupos do chaveiro que app e widget têm em comum: "EQUIPE.*" vira também um nome completo.
    private static var keychainGroups: [String] {
        let list = entitlements["keychain-access-groups"] as? [String] ?? []
        return list.flatMap { $0.hasSuffix(".*") ? [String($0.dropLast()) + "br.tegon.planner2027.shared", $0] : [$0] }
    }

    /// Devolve true quando o widget consegue ler o que foi gravado.
    static func write(_ data: Data) -> Bool {
        if let url = container?.appendingPathComponent(file), (try? data.write(to: url, options: .atomic)) != nil { return true }
        SecItemDelete(query as CFDictionary)
        for group in keychainGroups {
            var item = query
            item[kSecValueData as String] = data
            item[kSecAttrAccessGroup as String] = group
            item[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly
            if SecItemAdd(item as CFDictionary, nil) == errSecSuccess { return true }
        }
        return false
    }

    static func read() -> Data? {
        if let url = container?.appendingPathComponent(file), let data = try? Data(contentsOf: url) { return data }
        var search = query
        search[kSecReturnData as String] = true
        search[kSecMatchLimit as String] = kSecMatchLimitOne
        var result: CFTypeRef?
        return SecItemCopyMatching(search as CFDictionary, &result) == errSecSuccess ? result as? Data : nil
    }
}
