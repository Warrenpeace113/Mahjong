import AVFoundation
import ImageIO
import Network
import PhotosUI
import UIKit
import UniformTypeIdentifiers
import WebKit

private let side = 640.0 // how large a picture for the profile gets, along its short side

/// Shows the game (index.html) on the whole screen and does for it what a web page can't: see phone.js for what it can ask.
final class Game: UIViewController {
    private static let scheme = "mahjong"
    private static let home = URL(string: "mahjong://localhost/")! // this name lets a page lock and unlock what it sends over the internet
    private static let cranberry = "#8c2147"

    private let keep = Keep()
    private let lan = Lan()
    private let net = NWPathMonitor()
    private var web: WKWebView!
    private var bottom: NSLayoutConstraint! // the page ends where the keyboard begins
    private var id = ""                     // what the page calls this iPhone
    private var near = false                // whether to look for phones on the same Wi-Fi: not before the owner wants to play with others, because iOS asks for permission
    private var online = true, barred = false
    private var ready = false               // the page is there and can be called
    private var picture: String?            // one that came before that
    private var darkSigns = false           // the time and the battery, on a light page
    private var tiles: CGFloat?             // during a match, where the rack of tiles ends
    private var asleep = false
    private var nap: DispatchWorkItem?, still = UIBackgroundTaskIdentifier.invalid

    override func viewDidLoad() {
        super.viewDidLoad()
        lan.heard = { [weak self] text in DispatchQueue.main.async { self?.tell("fromWifi", text) } }
        lan.wifi = { [weak self] on in DispatchQueue.main.async { self?.tell("onWifi", on) } }
        lan.barred = { [weak self] on in DispatchQueue.main.async { self?.barred = on; self?.awake() } }
        net.pathUpdateHandler = { [weak self] path in
            let on = path.status == .satisfied
            DispatchQueue.main.async { self?.online = on; self?.run("Phone.now.online = \(on)") }
        }
        net.start(queue: DispatchQueue(label: "net"))
        let edge = UIScreenEdgePanGestureRecognizer(target: self, action: #selector(swiped))
        edge.edges = .left
        edge.delegate = self
        view.addGestureRecognizer(edge)
        for name in [UIResponder.keyboardWillChangeFrameNotification, UIResponder.keyboardWillHideNotification] { NotificationCenter.default.addObserver(self, selector: #selector(keyboard), name: name, object: nil) }
        show()
        #if DEBUG
        Check.shared.start { [weak self] in self?.web }
        #endif
    }

    private func show() {
        let files = keep.all(), old = web, c = WKWebViewConfiguration()
        ready = false
        near = files["near"] == "1"
        c.setURLSchemeHandler(self, forURLScheme: Game.scheme)
        c.userContentController.add(self, name: "phone")
        let now: [String: Any] = ["kind": UIDevice.current.userInterfaceIdiom == .pad ? "iPad" : "iPhone", "files": files, "online": online, "version": Game.version, "link": Game.link]
        c.userContentController.addUserScript(WKUserScript(source: Game.asset("phone.js") + "(\(Game.json(now)))", injectionTime: .atDocumentStart, forMainFrameOnly: true))
        c.mediaTypesRequiringUserActionForPlayback = [] // tiles may clack before the first tap
        c.defaultWebpagePreferences.preferredContentMode = .mobile

        let w = WKWebView(frame: view.bounds, configuration: c)
        web = w
        w.navigationDelegate = self
        w.uiDelegate = self
        w.allowsLinkPreview = false
        w.isOpaque = false // no white flash while the game opens
        w.scrollView.contentInsetAdjustmentBehavior = .never // the page itself keeps clear of the camera and the bar at the bottom
        w.scrollView.isScrollEnabled = false
        w.scrollView.delegate = self
        #if DEBUG
        w.isInspectable = true
        #endif
        for name in [UIResponder.keyboardWillShowNotification, UIResponder.keyboardWillHideNotification, UIResponder.keyboardWillChangeFrameNotification, UIResponder.keyboardDidChangeFrameNotification] { NotificationCenter.default.removeObserver(w, name: name, object: nil) } // we make room for the keyboard
        paint(files["look"] ?? Game.cranberry)
        w.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(w)
        old?.removeFromSuperview()
        bottom = w.bottomAnchor.constraint(equalTo: view.bottomAnchor)
        NSLayoutConstraint.activate([w.topAnchor.constraint(equalTo: view.topAnchor), w.leadingAnchor.constraint(equalTo: view.leadingAnchor), w.trailingAnchor.constraint(equalTo: view.trailingAnchor), bottom])
        w.load(URLRequest(url: Game.home))
    }

    /// Calls App.what(value) in the page.
    private func tell(_ what: String, _ value: Any) { run("App.\(what)(\(Game.json(value)))") }

    private func run(_ script: String) { web?.evaluateJavaScript(script, completionHandler: nil) }

    // MARK: - What the page asks for

    private func asked(_ what: String, _ a: [Any]) {
        let text = a.first as? String ?? "", on = a.first as? Bool ?? false
        switch what {
        case "write": if a.count > 1, let t = a[1] as? String { keep.write(text, t) }
        case "join": // look for other phones on the Wi-Fi. What they say comes back through App.fromWifi
            id = text
            if near, !asleep { lan.start(id) }
        case "near":
            if near { return }
            near = true
            keep.write("near", "1")
            if !id.isEmpty { lan.start(id) }
        case "say": lan.say(text)
        case "copy": UIPasteboard.general.string = text
        case "share": share(text)
        case "send": if let u = URL(string: Game.link) { share(u) }
        case "picture": if on { snap() } else { choose() }
        case "look": // the color of the page at the top and at the bottom
            paint(text)
            if a.count > 1, a[1] as? String == text { keep.write("look", text) } // for the next start
        case "guard": // during a match: between these heights, a swipe moves tiles
            let end = CGFloat((a.last as? NSNumber)?.doubleValue ?? 0)
            tiles = end > 0 ? end / (view.window?.screen.scale ?? 1) : nil
            setNeedsUpdateOfScreenEdgesDeferringSystemGestures()
        case "awake": UIApplication.shared.isIdleTimerDisabled = on
        case "buzz": buzz(a.first)
        case "settings": if let u = URL(string: UIApplication.openSettingsURLString) { UIApplication.shared.open(u) }
        default: break
        }
    }

    private func share(_ what: Any) {
        guard presentedViewController == nil else { return }
        let s = UIActivityViewController(activityItems: [what], applicationActivities: nil)
        s.popoverPresentationController?.sourceView = view // on an iPad it needs a place
        s.popoverPresentationController?.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.midY, width: 0, height: 0)
        s.popoverPresentationController?.permittedArrowDirections = []
        present(s, animated: true)
    }

    private func buzz(_ what: Any?) {
        if let beats = what as? [Any] { return UINotificationFeedbackGenerator().notificationOccurred(beats.count > 3 ? .success : .warning) } // you've won, or could now
        let ms = (what as? NSNumber)?.intValue ?? 10
        UIImpactFeedbackGenerator(style: ms < 14 ? .light : ms < 22 ? .medium : .heavy).impactOccurred()
    }

    // MARK: - The screen around the page

    private func paint(_ color: String) {
        guard color.count == 7, color.first == "#", let n = Int(color.dropFirst(), radix: 16) else { return }
        let parts = [n >> 16 & 255, n >> 8 & 255, n & 255].map { CGFloat($0) / 255 }, u = UIColor(red: parts[0], green: parts[1], blue: parts[2], alpha: 1)
        view.backgroundColor = u
        web.backgroundColor = u
        web.scrollView.backgroundColor = u
        web.underPageBackgroundColor = u
        let even = { (v: CGFloat) -> CGFloat in v <= 0.04045 ? v / 12.92 : pow((v + 0.055) / 1.055, 2.4) } // as the eye sees it
        let light: CGFloat = 0.2126 * even(parts[0]) + 0.7152 * even(parts[1]) + 0.0722 * even(parts[2])
        darkSigns = light > 0.3
        setNeedsStatusBarAppearanceUpdate()
    }

    override var preferredStatusBarStyle: UIStatusBarStyle { darkSigns ? .darkContent : .lightContent }

    /// On its side, the rack is close to the edge you swipe up from to leave the app. During a match that takes two swipes.
    override var preferredScreenEdgesDeferringSystemGestures: UIRectEdge { tiles.map { view.bounds.height - $0 < 60 } == true ? .bottom : [] }

    @objc private func keyboard(_ n: Notification) {
        guard let end = (n.userInfo?[UIResponder.keyboardFrameEndUserInfoKey] as? NSValue)?.cgRectValue, let screen = view.window?.screen else { return }
        let r = view.convert(end, from: screen.coordinateSpace), over = n.name == UIResponder.keyboardWillHideNotification || r.maxY < view.bounds.maxY - 1 ? 0 : max(0, view.bounds.maxY - r.minY) // one that floats covers nothing
        if bottom.constant == -over { return }
        bottom.constant = -over
        UIView.animate(withDuration: n.userInfo?[UIResponder.keyboardAnimationDurationUserInfoKey] as? Double ?? 0.25) { self.view.layoutIfNeeded() }
    }

    /// A swipe from the left edge goes back, as in other apps. During a match it doesn't: there it moves tiles.
    @objc private func swiped(_ g: UIScreenEdgePanGestureRecognizer) {
        if g.state == .began { run("window.__back && __back()") }
    }

    // MARK: - Coming and going

    /// A quick look at a message doesn't stop a game with others: it goes on for as long as iOS lets it.
    func sleep() {
        keep.flush()
        still = UIApplication.shared.beginBackgroundTask { [weak self] in self?.rest() }
        let w = DispatchWorkItem { [weak self] in self?.rest() }
        nap = w
        DispatchQueue.main.asyncAfter(deadline: .now() + 25, execute: w)
    }

    private func rest() {
        nap?.cancel()
        if asleep { return }
        asleep = true
        lan.stop()
        let task = still
        still = .invalid
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.3) { UIApplication.shared.endBackgroundTask(task) } // the others hear that we're gone
    }

    func wake() {
        nap?.cancel()
        if still != .invalid { UIApplication.shared.endBackgroundTask(still); still = .invalid }
        if !asleep { return }
        asleep = false
        if near, !id.isEmpty { lan.start(id) }
    }

    /// While iOS is still asking whether the game may look for others, that isn't a no.
    func awake() {
        guard UIApplication.shared.applicationState == .active else { return }
        DispatchQueue.main.asyncAfter(deadline: .now() + (barred ? 1.5 : 0)) { [weak self] in
            if let self, UIApplication.shared.applicationState == .active { self.tell("onBarred", self.barred) }
        }
    }

    // MARK: - Small things

    private static func asset(_ name: String) -> String {
        Bundle.main.url(forResource: name, withExtension: nil).flatMap { try? String(contentsOf: $0, encoding: .utf8) } ?? ""
    }

    private static func json(_ value: Any) -> String {
        (try? JSONSerialization.data(withJSONObject: value, options: .fragmentsAllowed)).map { String(decoding: $0, as: UTF8.self) } ?? "null"
    }

    /// Where a friend with an iPhone gets the app, once there is such a place.
    private static let link = Bundle.main.object(forInfoDictionaryKey: "AppLink") as? String ?? ""

    /// Like "1.2 (25 Dec 2026)". A build's number is the minutes since the start of 2026.
    private static let version: String = {
        let of = { (key: String) in Bundle.main.object(forInfoDictionaryKey: key) as? String ?? "" }, build = Double(of("CFBundleVersion")) ?? 0
        guard build > 1000 else { return of("CFBundleShortVersionString") }
        let f = DateFormatter()
        f.locale = Locale(identifier: "en_US_POSIX")
        f.timeZone = TimeZone(identifier: "UTC")
        f.dateFormat = "d MMM yyyy"
        return "\(of("CFBundleShortVersionString")) (\(f.string(from: Date(timeIntervalSince1970: 1_767_225_600 + build * 60))))"
    }()
}

// MARK: - The page

extension Game: WKURLSchemeHandler, WKScriptMessageHandler, WKNavigationDelegate, WKUIDelegate {
    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        guard let url = task.request.url else { return }
        let page = url.path.isEmpty || url.path == "/", sound = page ? nil : Game.sound(url.path), body = page ? Data(Game.asset("index.html").utf8) : sound ?? Data()
        if let r = HTTPURLResponse(url: url, statusCode: page || sound != nil ? 200 : 404, httpVersion: "HTTP/1.1", headerFields: ["Content-Type": page ? "text/html; charset=utf-8" : sound != nil ? "audio/mpeg" : "text/plain", "Content-Length": String(body.count), "Cache-Control": "no-store"]) { task.didReceive(r) }
        task.didReceive(body)
        task.didFinish()
    }

    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {}

    /// The music, and what you hear around the table: /sound/….mp3
    private static func sound(_ path: String) -> Data? {
        guard path.range(of: #"^/sound/[a-z0-9-]+\.mp3$"#, options: .regularExpression) != nil, let file = Bundle.main.url(forResource: String(path.dropFirst(7).dropLast(4)), withExtension: "mp3", subdirectory: "sound") else { return nil }
        return try? Data(contentsOf: file, options: .mappedIfSafe)
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.webView === web, let a = message.body as? [Any], let what = a.first as? String else { return }
        asked(what, Array(a.dropFirst()))
    }

    /// The page asks what was copied, and waits for the answer. iOS lets the owner decide when that comes from another app.
    func webView(_ webView: WKWebView, runJavaScriptTextInputPanelWithPrompt prompt: String, defaultText: String?, initiatedByFrame frame: WKFrameInfo) async -> String? {
        prompt == "paste" && UIPasteboard.general.hasStrings ? String((UIPasteboard.general.string ?? "").prefix(100_000)) : ""
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction) async -> WKNavigationActionPolicy {
        guard let url = action.request.url, url.scheme != Game.scheme else { return .allow }
        _ = await UIApplication.shared.open(url)
        return .cancel
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        guard webView === web else { return }
        ready = true
        run("Phone.now.online = \(online)")
        if let p = picture { got(p) }
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        if webView === web { show() } // iOS took its memory: open the game again where it was
    }
}

extension Game: UIScrollViewDelegate, UIGestureRecognizerDelegate {
    /// The page fits the screen. When a text field gets the keyboard, iOS would like to push the whole of it up.
    func scrollViewDidScroll(_ scrollView: UIScrollView) {
        if scrollView.contentOffset != .zero { scrollView.contentOffset = .zero }
    }

    func gestureRecognizerShouldBegin(_ g: UIGestureRecognizer) -> Bool { tiles == nil }

    func gestureRecognizer(_ g: UIGestureRecognizer, shouldRecognizeSimultaneouslyWith other: UIGestureRecognizer) -> Bool { true }
}

// MARK: - A picture for the profile, from the camera or from the ones on the iPhone. It comes back through App.gotPicture.

extension Game: PHPickerViewControllerDelegate, UIImagePickerControllerDelegate, UINavigationControllerDelegate {
    private func snap() {
        guard UIImagePickerController.isSourceTypeAvailable(.camera) else { return got("no camera") }
        AVCaptureDevice.requestAccess(for: .video) { yes in
            DispatchQueue.main.async { [weak self] in
                guard let self, self.presentedViewController == nil else { return }
                if !yes { return self.got("camera off") }
                let p = UIImagePickerController()
                p.sourceType = .camera
                if UIImagePickerController.isCameraDeviceAvailable(.front) { p.cameraDevice = .front } // it's a picture of yourself
                p.delegate = self
                p.modalPresentationStyle = .fullScreen
                self.present(p, animated: true)
            }
        }
    }

    private func choose() {
        guard presentedViewController == nil else { return }
        var c = PHPickerConfiguration()
        c.filter = .images
        let p = PHPickerViewController(configuration: c)
        p.delegate = self
        present(p, animated: true)
    }

    func imagePickerControllerDidCancel(_ picker: UIImagePickerController) { picker.dismiss(animated: true) }

    func imagePickerController(_ picker: UIImagePickerController, didFinishPickingMediaWithInfo info: [UIImagePickerController.InfoKey: Any]) {
        picker.dismiss(animated: true)
        got((info[.originalImage] as? UIImage).map(Game.small) ?? "unreadable")
    }

    func picker(_ picker: PHPickerViewController, didFinishPicking results: [PHPickerResult]) {
        picker.dismiss(animated: true)
        guard let one = results.first?.itemProvider else { return }
        one.loadDataRepresentation(forTypeIdentifier: UTType.image.identifier) { data, _ in
            let text = data.flatMap(Game.upright).map(Game.small) ?? "unreadable"
            DispatchQueue.main.async { [weak self] in self?.got(text) }
        }
    }

    private func got(_ text: String) {
        picture = ready ? nil : text
        if ready { tell("gotPicture", text) }
    }

    /// A picture the right way up, without ever having all of a large one in memory.
    nonisolated private static func upright(_ data: Data) -> UIImage? {
        guard let s = CGImageSourceCreateWithData(data as CFData, nil), let p = CGImageSourceCopyPropertiesAtIndex(s, 0, nil) as? [CFString: Any],
              let w = (p[kCGImagePropertyPixelWidth] as? NSNumber)?.doubleValue, let h = (p[kCGImagePropertyPixelHeight] as? NSNumber)?.doubleValue, min(w, h) > 0 else { return nil }
        let o: [CFString: Any] = [kCGImageSourceCreateThumbnailFromImageAlways: true, kCGImageSourceCreateThumbnailWithTransform: true, kCGImageSourceThumbnailMaxPixelSize: Int(max(w, h) * min(1, side / min(w, h)) + 1)]
        return CGImageSourceCreateThumbnailAtIndex(s, 0, o as CFDictionary).map { UIImage(cgImage: $0) }
    }

    nonisolated private static func small(_ image: UIImage) -> String {
        let w = image.size.width * image.scale, h = image.size.height * image.scale, k = min(1, CGFloat(side) / min(w, h)), size = CGSize(width: max(1, (w * k).rounded()), height: max(1, (h * k).rounded()))
        let f = UIGraphicsImageRendererFormat()
        f.scale = 1
        f.opaque = true
        f.preferredRange = .standard
        let jpeg = UIGraphicsImageRenderer(size: size, format: f).jpegData(withCompressionQuality: 0.88) { c in
            UIColor.white.setFill()
            c.fill(CGRect(origin: .zero, size: size))
            image.draw(in: CGRect(origin: .zero, size: size))
        }
        return "data:image/jpeg;base64," + jpeg.base64EncodedString()
    }
}
