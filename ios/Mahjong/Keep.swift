import Foundation

/// What the game remembers: the match, the settings, the cards and the people, one file each. The game saves after every
/// move, so the newest text is written a moment later, and right away when the app goes to the background. The same as
/// Keep.java in the Android app.
final class Keep {
    private let dir: URL
    private let disk = DispatchQueue(label: "keep")
    private var waiting: [String: String] = [:]
    private var planned = false

    init() {
        dir = URL.applicationSupportDirectory.appending(path: "game", directoryHint: .isDirectory)
        try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
    }

    /// Everything that was saved, by its name.
    func all() -> [String: String] {
        disk.sync {
            var found: [String: String] = [:]
            for file in (try? FileManager.default.contentsOfDirectory(at: dir, includingPropertiesForKeys: nil)) ?? [] where file.pathExtension == "json" {
                found[file.deletingPathExtension().lastPathComponent] = try? String(contentsOf: file, encoding: .utf8)
            }
            return found.merging(waiting) { _, new in new }
        }
    }

    func write(_ name: String, _ text: String) {
        guard name.range(of: "^[a-z0-9-]{1,60}$", options: .regularExpression) != nil else { return }
        disk.async { [self] in
            waiting[name] = text
            if planned { return }
            planned = true
            disk.asyncAfter(deadline: .now() + 0.5) { self.save() }
        }
    }

    func flush() {
        disk.sync { save() }
    }

    private func save() {
        planned = false
        for (name, text) in waiting where (try? Data(text.utf8).write(to: dir.appending(path: name + ".json"), options: .atomic)) != nil {
            waiting[name] = nil // what couldn't be written now is written with the next save
        }
    }
}
