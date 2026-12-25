#if DEBUG
import Foundation
import Network
import WebKit

/// For check/ios.js: runs a script in the page and sends back what it returns, a line each. Not in the app that people get.
final class Check {
    static let shared = Check()
    private var door: NWListener?
    private var web: () -> WKWebView? = { nil }

    func start(_ web: @escaping () -> WKWebView?) {
        guard let port = ProcessInfo.processInfo.environment["CHECK_PORT"].flatMap({ NWEndpoint.Port($0) }), let l = try? NWListener(using: .tcp, on: port) else { return }
        self.web = web
        l.newConnectionHandler = { [weak self] c in
            c.start(queue: .main)
            self?.read(c, Data())
        }
        l.start(queue: .main)
        door = l
    }

    private func read(_ c: NWConnection, _ had: Data) {
        c.receive(minimumIncompleteLength: 1, maximumLength: 1 << 20) { [weak self] data, _, done, e in
            guard let self, let data, e == nil else { return c.cancel() }
            var all = had + data
            while let end = all.firstIndex(of: 10) {
                let line = Data(all[all.startIndex..<end])
                all = Data(all[all.index(after: end)...])
                self.run(line, c)
            }
            if done { c.cancel() } else { self.read(c, all) }
        }
    }

    private func run(_ line: Data, _ c: NWConnection) {
        let answer = { (o: [String: String]) in
            let d = (try? JSONSerialization.data(withJSONObject: o)) ?? Data()
            c.send(content: d + Data([10]), completion: .contentProcessed { _ in })
        }
        DispatchQueue.main.async {
            guard let script = (try? JSONSerialization.jsonObject(with: line, options: .fragmentsAllowed)) as? String, let web = self.web() else { return answer(["error": "no page"]) }
            web.callAsyncJavaScript(script, arguments: [:], in: nil, in: .page) { r in
                switch r {
                case .success(let v): answer(["value": v as? String ?? "null"])
                case .failure(let e): answer(["error": "\((e as NSError).userInfo)"])
                }
            }
        }
    }
}
#endif
