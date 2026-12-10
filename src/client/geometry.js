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

export function notePosition(frame, container, mark, popover, gap = 8) {
  const x = frame.left - container.left + (mark.start.x + mark.end.x) * frame.width / 2
  const top = frame.top - container.top + Math.min(mark.start.y, mark.end.y) * frame.height
  const bottom = frame.top - container.top + Math.max(mark.start.y, mark.end.y) * frame.height
  const before = top - popover.height - gap
  const after = bottom + gap
  const below = after + popover.height + gap <= container.height || before < gap && container.height - after >= top
  return {
    left: Math.max(gap, Math.min(x - popover.width / 2, container.width - popover.width - gap)),
    top: Math.max(gap, Math.min(below ? after : before, container.height - popover.height - gap)),
  }
}

function prepareCanvas(canvas, { width, height }) {
  if (canvas.width !== width) canvas.width = width
  if (canvas.height !== height) canvas.height = height
  const context = canvas.getContext('2d')
  context.clearRect(0, 0, width, height)
  return context
}

function bounds(node, width, height) {
  const left = Math.min(node.start.x, node.end.x) * width
  const top = Math.min(node.start.y, node.end.y) * height
  return [left, top, Math.abs(node.end.x - node.start.x) * width, Math.abs(node.end.y - node.start.y) * height]
}

export function drawLayoutGrid(canvas, frame, nodes, accent) {
  const context = prepareCanvas(canvas, frame)
  const { width, height } = frame
  context.save()
  context.lineWidth = Math.max(1, Math.min(width, height) / 320)
  context.strokeStyle = accent
  context.globalAlpha = 0.45
  context.beginPath()
  for (const node of nodes) context.rect(...bounds(node, width, height))
  context.stroke()
  context.restore()
}

function drawAnnotations(context, { width, height }, annotations, outline) {
  const unit = Math.max(2, Math.min(width, height) / 160)
  const accent = outline.accent || '#3d60d4'
  const marker = '#3150b8'
  function drawOutline(rect, color) {
    context.lineWidth = unit * 1.25
    context.strokeStyle = '#fff'
    context.strokeRect(...rect)
    context.lineWidth = unit * 0.65
    context.strokeStyle = color
    context.strokeRect(...rect)
  }
  context.save()
  if (outline.highlight) drawOutline(bounds(outline.highlight, width, height), accent)
  context.font = 'bold ' + (unit * 3.6) + 'px sans-serif'
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  annotations.forEach((annotation, index) => {
    const active = outline.activeId != null && annotation.id === outline.activeId
    const rect = bounds(annotation, width, height)
    const [left, top, w, h] = rect
    const radius = unit * (active ? 2.9 : 2.55)
    if (w > unit * 2 || h > unit * 2) drawOutline(rect, active ? accent : marker)
    const x = Math.min(width - radius, Math.max(radius, left))
    const y = Math.min(height - radius, Math.max(radius, top))
    context.beginPath()
    context.arc(x, y, radius, 0, 2 * Math.PI)
    context.fillStyle = active ? accent : marker
    context.fill()
    context.lineWidth = unit * (active ? 1.25 : 1)
    context.strokeStyle = '#fff'
    context.stroke()
    context.fillStyle = '#fff'
    context.fillText(String(annotation.id ?? index + 1), x, y)
  })
  context.restore()
}

export function drawAnnotationOverlay(canvas, frame, annotations, outline) {
  drawAnnotations(prepareCanvas(canvas, frame), frame, annotations, outline)
}

export function drawMarkers(canvas, frame, annotations) {
  const context = prepareCanvas(canvas, frame)
  context.drawImage(frame, 0, 0)
  drawAnnotations(context, frame, annotations, {})
}
