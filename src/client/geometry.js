export const clamp = value => Math.max(0, Math.min(1, value))

export function pointOnFrame(x, y, rect, width, height, keepOutside = false) {
  if (!rect.width || !rect.height || !width || !height) return null
  const scale = Math.min(rect.width / width, rect.height / height)
  const renderedWidth = width * scale
  const renderedHeight = height * scale
  const px = (x - rect.left - (rect.width - renderedWidth) / 2) / renderedWidth
  const py = (y - rect.top - (rect.height - renderedHeight) / 2) / renderedHeight
  if (!keepOutside && (px < 0 || px > 1 || py < 0 || py > 1)) return null
  return { x: clamp(px), y: clamp(py) }
}

export function unrotate(point, rotation) {
  switch ((rotation + 360) % 360) {
    case 90: return { x: point.y, y: 1 - point.x }
    case 180: return { x: 1 - point.x, y: 1 - point.y }
    case 270: return { x: 1 - point.y, y: point.x }
    default: return point
  }
}

export function drawMarkers(canvas, frame, annotations, outline = {}) {
  const context = canvas.getContext('2d')
  const { width, height } = frame
  if (canvas.width !== width) canvas.width = width
  if (canvas.height !== height) canvas.height = height
  context.drawImage(frame, 0, 0)
  const unit = Math.max(2, Math.min(width, height) / 160)
  context.save()
  const outlineElement = node => {
    const left = node.start.x * width
    const top = node.start.y * height
    const w = (node.end.x - node.start.x) * width
    const h = (node.end.y - node.start.y) * height
    context.strokeRect(left, top, w, h)
    if (node === outline.highlight) context.fillRect(left, top, w, h)
  }
  context.lineWidth = unit / 2
  context.strokeStyle = '#6bc9ff80'
  outline.nodes?.forEach(outlineElement)
  if (outline.highlight) {
    context.fillStyle = '#4cb8ff2b'
    context.strokeStyle = '#83dcff'
    context.lineWidth = unit * 1.15
    outlineElement(outline.highlight)
  }
  context.lineWidth = unit
  context.font = 'bold ' + (unit * 3.6) + 'px sans-serif'
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  annotations.forEach((annotation, index) => {
    const left = Math.min(annotation.start.x, annotation.end.x) * width
    const top = Math.min(annotation.start.y, annotation.end.y) * height
    const w = Math.abs(annotation.start.x - annotation.end.x) * width
    const h = Math.abs(annotation.start.y - annotation.end.y) * height
    const radius = unit * 2.55
    context.strokeStyle = '#fff'
    if (w > unit * 2 || h > unit * 2) {
      context.strokeRect(left, top, w, h)
      context.strokeStyle = '#f05038'
      context.strokeRect(left + unit / 2, top + unit / 2, w, h)
    }
    const x = Math.min(width - radius, Math.max(radius, left))
    const y = Math.min(height - radius, Math.max(radius, top))
    context.beginPath()
    context.arc(x, y, radius, 0, 2 * Math.PI)
    context.fillStyle = '#bf3827'
    context.fill()
    context.strokeStyle = '#fff'
    context.stroke()
    context.fillStyle = '#fff'
    context.fillText(String(index + 1), x, y)
  })
  context.restore()
}
