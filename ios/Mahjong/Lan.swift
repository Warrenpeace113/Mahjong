import Foundation
import Network

/// Phones on the same Wi-Fi, or on one phone's hotspot. What one phone says, the others hear. A text always says how
/// things stand now, so only the newest one counts.
///
/// The connections are the same as in Lan.java, so iPhones and Android phones sit at one table. They find each other in
/// another way, though: Android phones call out to everyone, which Apple doesn't let an app do. So every phone also puts up
/// a sign (Bonjour), and iPhones look for signs. Android phones don't: theirs ends in "-a", and an iPhone that sees it
/// connects.
final class Lan {
    static let sign = "_amjong._tcp"
    private static let longest = 20000, most = 24 // bytes in a text, phones
    private static let beat = 4.0, silence = 14.0, patience = 4.0, again = 4.5, polite = 5.0 // seconds
    private static let ear: NWEndpoint.Port = 21987 // where Android phones listen for calls

    // These are called on a queue of our own
    var heard: (String) -> Void = { _ in }
    /// Whether there is a network that other phones could be on.
    var wifi: (Bool) -> Void = { _ in }
    /// Whether the iPhone's settings keep us from finding anyone.
    var barred: (Bool) -> Void = { _ in }

    /// Whom to call besides the phone or router that runs this Wi-Fi. For tests.
    var also: [NWEndpoint.Host] = []

    private struct Sign {
        var at: NWEndpoint
        var mute: Bool          // an Android phone, which can't see ours
        var since: Double       // when we saw it, or lost the connection
        var tried = -Lan.again
    }

    private let q = DispatchQueue(label: "lan")
    private var me = "", last = ""
    private var door: NWListener?, search: NWBrowser?, path: NWPathMonitor?, clock: DispatchSourceTimer?
    private var signs: [String: Sign] = [:]  // by the other phone's id
    private var links: [String: Link] = [:]  // the same
    private var open: [ObjectIdentifier: Link] = [:] // these, and those that haven't said who they are
    private var up: Bool?, shut: Bool?, no = false, ticks = 0

    func start(_ id: String) {
        q.async { [self] in
            halt()
            me = id
            last = ""
            let p = NWPathMonitor(requiredInterfaceType: .wifi)
            p.start(queue: q)
            path = p
            let t = DispatchSource.makeTimerSource(queue: q)
            t.schedule(deadline: .now(), repeating: .seconds(1))
            t.setEventHandler { [weak self] in self?.tick() }
            t.resume()
            clock = t
        }
    }

    func stop() {
        q.async { [self] in halt() }
    }

    /// Tell every phone, and whoever connects later.
    func say(_ text: String) {
        q.async { [self] in
            last = text
            for l in links.values { put(l, text) }
        }
    }

    private func halt() {
        clock?.cancel()
        door?.cancel()
        search?.cancel()
        path?.cancel()
        (clock, door, search, path) = (nil, nil, nil, nil)
        for l in open.values { close(l) }
        links = [:]
        signs = [:]
        (up, shut, no, ticks) = (nil, nil, false, 0)
    }

    private var now: Double { Double(DispatchTime.now().uptimeNanoseconds) / 1e9 }

    // MARK: - Finding each other

    /// Every second
    private func tick() {
        if door == nil { answer() }
        if search == nil { look() }
        let net = Lan.network()
        if up != net { up = net; wifi(net) }
        if shut != no { shut = no; barred(no) }
        let t = now
        for l in open.values {
            if t - l.heard > Lan.silence { close(l) } else if !l.busy, t - l.said >= Lan.beat, !l.id.isEmpty { put(l, "") } // nothing new: an empty line shows we're still here
        }
        dial()
        ticks += 1
        if ticks % 2 == 0, net { call() }
        if ticks % 10 == 0, no { search?.cancel(); search = nil } // perhaps we may by now
    }

    /// Our sign, and a door for those who follow it
    private func answer() {
        guard let l = try? NWListener(using: Lan.tcp()) else { return }
        l.service = NWListener.Service(name: me, type: Lan.sign)
        l.newConnectionHandler = { [weak self] c in
            guard let self, self.door === l, self.open.count < Lan.most else { return c.cancel() }
            self.begin(c, dialed: false)
        }
        l.stateUpdateHandler = { [weak self] s in
            guard let self, self.door === l else { return }
            if case .failed = s { l.cancel(); self.door = nil } // the clock opens another one
        }
        door = l
        l.start(queue: q)
    }

    private func look() {
        let b = NWBrowser(for: .bonjour(type: Lan.sign, domain: nil), using: Lan.tcp())
        b.browseResultsChangedHandler = { [weak self] found, _ in
            guard let self, self.search === b else { return }
            var all: [String: Sign] = [:]
            for (name, at) in found.compactMap({ r -> (String, NWEndpoint)? in if case let .service(name, _, _, _) = r.endpoint { return (name, r.endpoint) } else { return nil } }).sorted(by: { $0.0 < $1.0 }) {
                guard let (id, mute) = Lan.read(name), id != self.me else { continue } // of two signs with one id, the later one has a number at its end
                all[id] = Sign(at: at, mute: mute, since: self.signs[id]?.since ?? self.now, tried: self.signs[id]?.tried ?? -Lan.again)
            }
            self.signs = all
            self.dial()
        }
        b.stateUpdateHandler = { [weak self] s in
            guard let self, self.search === b else { return }
            switch s {
            case .waiting(let e), .failed(let e):
                if case .dns(let code) = e, code == -65570 { self.no = true } // the owner said no
                if case .failed = s { b.cancel(); self.search = nil }
            case .ready: self.no = false
            default: break
            }
        }
        search = b
        b.start(queue: q)
    }

    private static func read(_ name: String) -> (id: String, mute: Bool)? {
        guard let id = name.range(of: "^[a-z0-9]{4,24}", options: .regularExpression), let all = name.range(of: "^[a-z0-9]{4,24}(-a)?( ?\\(\\d+\\)|-\\d+)?$", options: .regularExpression) else { return nil }
        return (String(name[id]), name[all].dropFirst(name[id].count).hasPrefix("-a"))
    }

    /// The phone whose id comes first connects. If that doesn't work out, the other one tries too.
    private func dial() {
        for (id, s) in signs where links[id] == nil && open.count < Lan.most {
            if now - s.tried < Lan.again || !s.mute && me > id && now - s.since < Lan.polite { continue }
            signs[id]?.tried = now
            begin(NWConnection(to: s.at, using: Lan.tcp()), dialed: true)
        }
    }

    /// An Android phone whose hotspot we're on may not get our sign. It hears a call, though, and then connects to us.
    private func call() {
        guard let port = door?.port else { return }
        for host in (path?.currentPath.gateways ?? []).compactMap({ e -> NWEndpoint.Host? in if case let .hostPort(host, _) = e { return host } else { return nil } }) + also {
            let c = NWConnection(host: host, port: Lan.ear, using: .udp)
            c.start(queue: q)
            c.send(content: Data("MJ1 \(me) \(port.rawValue)".utf8), completion: .contentProcessed { _ in })
            q.asyncAfter(deadline: .now() + 1.5) { c.cancel() }
        }
    }

    // MARK: - One connection

    private final class Link {
        let c: NWConnection
        let dialed: Bool
        var id = "", next: String?, buffer = Data()
        var busy = false, closed = false
        var heard: Double, said: Double

        init(_ c: NWConnection, _ dialed: Bool, _ now: Double) {
            (self.c, self.dialed, heard, said) = (c, dialed, now, now)
        }
    }

    private func begin(_ c: NWConnection, dialed: Bool) {
        let l = Link(c, dialed, now)
        open[ObjectIdentifier(l)] = l
        c.stateUpdateHandler = { [weak self, weak l] s in
            guard let self, let l, !l.closed else { return }
            switch s {
            case .ready:
                self.put(l, "MJ1 " + self.me)
                self.read(l)
            case .waiting, .failed, .cancelled: self.close(l)
            default: break
            }
        }
        c.start(queue: q)
        q.asyncAfter(deadline: .now() + Lan.patience) { [weak self, weak l] in
            if let l, l.id.isEmpty { self?.close(l) } // nobody there
        }
    }

    /// Sends a line. While one is on its way, only the newest of the others waits.
    private func put(_ l: Link, _ text: String) {
        if l.closed { return }
        if l.busy { l.next = text; return }
        l.busy = true
        l.said = now
        l.c.send(content: Data((text + "\n").utf8), completion: .contentProcessed { [weak self, weak l] e in
            guard let self, let l, !l.closed else { return }
            if e != nil { return self.close(l) }
            l.busy = false
            if let n = l.next { l.next = nil; self.put(l, n) }
        })
    }

    private func read(_ l: Link) {
        l.c.receive(minimumIncompleteLength: 1, maximumLength: 65536) { [weak self, weak l] data, _, done, e in
            guard let self, let l, !l.closed else { return }
            if let data, !data.isEmpty { l.heard = self.now; l.buffer.append(data); self.lines(l) }
            if l.closed { return }
            if done || e != nil || l.buffer.count > Lan.longest { return self.close(l) }
            self.read(l)
        }
    }

    private func lines(_ l: Link) {
        var text = "" // when several have come at once, the last one counts
        while let end = l.buffer.firstIndex(of: 10) {
            let line = String(decoding: l.buffer[l.buffer.startIndex..<end], as: UTF8.self)
            l.buffer = Data(l.buffer[l.buffer.index(after: end)...])
            if l.id.isEmpty {
                let w = line.split(separator: " ", omittingEmptySubsequences: false).map(String.init)
                guard w.count == 2, w[0] == "MJ1", w[1] != me, w[1].range(of: "^[a-z0-9]{4,24}$", options: .regularExpression) != nil else { return close(l) }
                l.id = w[1]
                if !enter(l) { return close(l) }
            } else if !line.isEmpty, line.utf8.count <= Lan.longest { text = line }
        }
        if !text.isEmpty { heard(text) }
    }

    /// Two phones may have connected to each other at the same moment: both keep the same one of the two.
    private func enter(_ l: Link) -> Bool {
        let old = links[l.id], first = me < l.id
        if let old, old.dialed == first, l.dialed != first { return false }
        links[l.id] = l
        if let old { close(old) }
        if !last.isEmpty { put(l, last) }
        return true
    }

    private func close(_ l: Link) {
        if l.closed { return }
        l.closed = true
        l.c.cancel()
        open[ObjectIdentifier(l)] = nil
        if let there = links[l.id], there === l {
            links[l.id] = nil
            signs[l.id]?.since = now
            signs[l.id]?.tried = -Lan.again
        }
    }

    // MARK: - Small things

    private static func tcp() -> NWParameters {
        let t = NWProtocolTCP.Options()
        t.noDelay = true
        t.connectionTimeout = 4
        let p = NWParameters(tls: nil, tcp: t)
        p.prohibitedInterfaceTypes = [.cellular]
        return p
    }

    /// Whether the phone is on a network with others: one that has an address for calling everyone on it, which mobile data hasn't.
    private static func network() -> Bool {
        var list: UnsafeMutablePointer<ifaddrs>?
        guard getifaddrs(&list) == 0, let first = list else { return false }
        defer { freeifaddrs(list) }
        return sequence(first: first, next: { $0.pointee.ifa_next }).contains { i in
            let f = Int32(i.pointee.ifa_flags)
            return i.pointee.ifa_addr?.pointee.sa_family == UInt8(AF_INET) && f & IFF_UP != 0 && f & IFF_RUNNING != 0 && f & IFF_BROADCAST != 0 && f & IFF_LOOPBACK == 0 && f & IFF_POINTOPOINT == 0
        }
    }
}
