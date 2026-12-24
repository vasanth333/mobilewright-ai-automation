// Renders a label banner PNG for recordings: swift scripts/make-label.swift <text> <hex-bg> <width> <height> <out.png>
import AppKit

let args = CommandLine.arguments
let text = args[1]
let hex = args[2]
let width = Int(args[3])!
let height = Int(args[4])!
let out = args[5]

func color(_ hex: String) -> NSColor {
    let v = UInt32(hex, radix: 16)!
    return NSColor(
        srgbRed: CGFloat((v >> 16) & 0xff) / 255, green: CGFloat((v >> 8) & 0xff) / 255,
        blue: CGFloat(v & 0xff) / 255, alpha: 1)
}

let rep = NSBitmapImageRep(
    bitmapDataPlanes: nil, pixelsWide: width, pixelsHigh: height, bitsPerSample: 8,
    samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB,
    bytesPerRow: 0, bitsPerPixel: 0)!
NSGraphicsContext.saveGraphicsState()
NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)
color(hex).setFill()
NSRect(x: 0, y: 0, width: width, height: height).fill()
let style = NSMutableParagraphStyle()
style.alignment = .center
// Start at 42% of the banner height and shrink until the text fits on one line.
var fontSize = CGFloat(height) * 0.42
var s: NSAttributedString
repeat {
    let attrs: [NSAttributedString.Key: Any] = [
        .font: NSFont.boldSystemFont(ofSize: fontSize),
        .foregroundColor: NSColor.white,
        .paragraphStyle: style,
    ]
    s = NSAttributedString(string: text, attributes: attrs)
    fontSize -= 1
} while s.size().width > CGFloat(width) * 0.94 && fontSize > 8
let size = s.size()
s.draw(in: NSRect(x: 0, y: (CGFloat(height) - size.height) / 2, width: CGFloat(width), height: size.height))
NSGraphicsContext.restoreGraphicsState()
try! rep.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: out))
