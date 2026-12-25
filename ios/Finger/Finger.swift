import XCTest

/// A finger for check/ios.js, which says over a connection on this machine what it should do: a line of JSON each, answered by
/// a line. That way the page gets real touches, and the parts of iOS around it can be tapped as well.
final class Finger: XCTestCase {
    @MainActor
    func testFinger() throws {
        continueAfterFailure = true
        let port = UInt16(ProcessInfo.processInfo.environment["FINGER_PORT"] ?? "") ?? 8766, size = socklen_t(MemoryLayout<sockaddr_in>.size)
        let door = socket(AF_INET, SOCK_STREAM, 0)
        var yes: Int32 = 1, at = sockaddr_in()
        setsockopt(door, SOL_SOCKET, SO_REUSEADDR, &yes, socklen_t(MemoryLayout<Int32>.size))
        at.sin_len = UInt8(size)
        at.sin_family = sa_family_t(AF_INET)
        at.sin_port = port.bigEndian
        at.sin_addr.s_addr = inet_addr("127.0.0.1")
        let ok = withUnsafePointer(to: &at) { $0.withMemoryRebound(to: sockaddr.self, capacity: 1) { bind(door, $0, size) } }
        guard ok == 0, listen(door, 4) == 0 else { return XCTFail("port \(port) is taken") }
        while true {
            let c = accept(door, nil, nil)
            guard c >= 0, let f = fdopen(c, "r") else { return XCTFail("no connection") }
            var text: UnsafeMutablePointer<CChar>?, room = 0
            while getline(&text, &room, f) > 0, let text {
                guard let o = (try? JSONSerialization.jsonObject(with: Data(String(cString: text).utf8))) as? [String: Any] else { continue }
                if o["do"] as? String == "end" { fclose(f); close(door); return }
                let d = ((try? JSONSerialization.data(withJSONObject: ["value": perform(o)])) ?? Data("{}".utf8)) + Data([10])
                _ = d.withUnsafeBytes { write(c, $0.baseAddress, d.count) }
            }
            free(text)
            fclose(f)
        }
    }

    @MainActor
    private func perform(_ o: [String: Any]) -> Any {
        let app = XCUIApplication(bundleIdentifier: o["app"] as? String ?? "com.warrenpeace113.mahjong"), text = o["text"] as? String ?? ""
        let n = { (k: String, or: Double) in (o[k] as? NSNumber)?.doubleValue ?? or }
        let spot = { (x: String, y: String) in app.coordinate(withNormalizedOffset: .zero).withOffset(CGVector(dx: n(x, 0), dy: n(y, 0))) }
        let what = o["do"] as? String ?? ""
        if what == "launch" { // the test has to start an app itself to be able to touch it
            app.launchEnvironment = o["with"] as? [String: String] ?? [:]
            app.launch()
            return true
        }
        if what.isEmpty { return "ready" }
        if !["open", "home", "turn"].contains(what), app.state != .runningForeground { return "it isn't in front" }
        switch what {
        case "tap": spot("x", "y").tap()
        case "press": spot("x", "y").press(forDuration: n("s", 1))
        case "drag": spot("x", "y").press(forDuration: n("s", 0.05), thenDragTo: spot("x2", "y2"), withVelocity: XCUIGestureVelocity(rawValue: CGFloat(n("v", 500))), thenHoldForDuration: 0.1)
        case "type": app.typeText(text)
        case "button", "any": // by its name
            let kind: XCUIElement.ElementType = what == "any" ? .any : .button
            let e = app.descendants(matching: kind).matching(NSPredicate(format: "label ==[c] %@ OR identifier ==[c] %@", text, text)).firstMatch
            if !e.waitForExistence(timeout: n("s", 5)) { return false }
            e.tap()
        case "photo": // the newest one in the picker
            let l = app.images.matching(NSPredicate(format: "label BEGINSWITH[c] 'Photo'"))
            if !l.firstMatch.waitForExistence(timeout: n("s", 12)) { return false }
            let f = l.element(boundBy: 0).frame // the picker belongs to iOS, so a tap has to go by the place
            app.coordinate(withNormalizedOffset: .zero).withOffset(CGVector(dx: f.midX, dy: f.midY)).tap()
        case "turn": XCUIDevice.shared.orientation = ["left": .landscapeLeft, "right": .landscapeRight, "down": .portraitUpsideDown][text] ?? .portrait
        case "home": XCUIDevice.shared.press(.home)
        case "open": app.activate()
        case "tree": return String(app.debugDescription.prefix(60000))
        default: return "what?"
        }
        return true
    }
}
