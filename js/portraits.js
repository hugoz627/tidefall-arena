// 头像与选角近景同源，分别裁切和编码，避免在小图标处载入整张立绘。
function portrait(kind, mini = false) {
  const size = mini ? 'face' : 'portrait'
  return '<img alt="" draggable="false" src="art/crew/' + size + '-' + kind + '.webp">'
}
