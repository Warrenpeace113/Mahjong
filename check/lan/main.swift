import Foundation

// Several iPhones' Lan in one process on a Mac, for check/lan.js: the same words as in LanMain.java.
// In: "phone what text", a line each. Out: the same way.
var phones: [String: Lan] = [:]
let out = DispatchQueue(label: "out")
func tell(_ line: String) { out.async { FileHandle.standardOutput.write(Data((line + "\n").utf8)) } }

DispatchQueue(label: "in").async {
    while let line = readLine() {
        let w = line.split(separator: " ", maxSplits: 2).map(String.init)
        if w.count < 2 { continue }
        let n = w[0], p = phones[n] ?? {
            let l = Lan()
            l.heard = { tell("\(n) heard \($0)") }
            l.wifi = { tell("\(n) wifi \($0)") }
            l.barred = { tell("\(n) barred \($0)") }
            l.also = ["127.0.0.1"]
            phones[n] = l
            return l
        }()
        switch w[1] {
        case "join": p.start(w[2])
        case "say": p.say(w[2])
        case "stop": p.stop()
        default: break
        }
    }
    exit(0)
}
dispatchMain()
