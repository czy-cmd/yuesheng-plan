/* 跃升计划 5.0 —— 轻量 Markdown 渲染（无外部依赖，先转义再生成标签） */
(function () {
  'use strict';
  function esc(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
  function inline(s) {
    s = s.replace(/\u0060([^\u0060]+)\u0060/g, function (m, c) { return '<code>' + c + '</code>'; });
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, function (m, a, b) { return a + '<em>' + b + '</em>'; });
    s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
    return s;
  }
  function render(src) {
    var lines = String(src || '').replace(/\r\n?/g, '\n').split('\n');
    var out = [], i = 0;
    function isBlank(x) { return !x || !x.trim(); }
    function tableAt(idx) {
      return idx + 1 < lines.length && /^\s*\|/.test(lines[idx]) && /^\s*\|[\s:|-]+\|?\s*$/.test(lines[idx + 1]);
    }
    while (i < lines.length) {
      var line = lines[i];
      if (isBlank(line)) { i++; continue; }
      if (/^#{1,6}\s+/.test(line)) {
        var m = line.match(/^(#{1,6})\s+(.*)$/);
        var lv = m[1].length;
        out.push('<h' + lv + '>' + inline(esc(m[2].trim())) + '</h' + lv + '>');
        i++; continue;
      }
      if (/^\s*(---+|\*\*\*+)\s*$/.test(line)) { out.push('<hr>'); i++; continue; }
      if (/^\s*>\s?/.test(line)) {
        var q = [];
        while (i < lines.length && /^\s*>\s?/.test(lines[i])) { q.push(lines[i].replace(/^\s*>\s?/, '')); i++; }
        out.push('<blockquote>' + inline(esc(q.join(' ').trim())) + '</blockquote>');
        continue;
      }
      if (tableAt(i)) {
        function cells(x) {
          return x.replace(/^\s*\|/, '').replace(/\|\s*$/, '').split('|').map(function (c) { return c.trim(); });
        }
        var head = cells(lines[i]);
        i += 2;
        var html = '<table><thead><tr>' + head.map(function (c) { return '<th>' + inline(esc(c)) + '</th>'; }).join('') + '</tr></thead><tbody>';
        while (i < lines.length && /^\s*\|/.test(lines[i])) {
          html += '<tr>' + cells(lines[i]).map(function (c) { return '<td>' + inline(esc(c)) + '</td>'; }).join('') + '</tr>';
          i++;
        }
        out.push(html + '</tbody></table>');
        continue;
      }
      if (/^\s*[-*+]\s+/.test(line)) {
        var ul = [];
        while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) { ul.push(lines[i].replace(/^\s*[-*+]\s+/, '')); i++; }
        out.push('<ul>' + ul.map(function (x) { return '<li>' + inline(esc(x)) + '</li>'; }).join('') + '</ul>');
        continue;
      }
      if (/^\s*\d+\.\s+/.test(line)) {
        var ol = [];
        while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) { ol.push(lines[i].replace(/^\s*\d+\.\s+/, '')); i++; }
        out.push('<ol>' + ol.map(function (x) { return '<li>' + inline(esc(x)) + '</li>'; }).join('') + '</ol>');
        continue;
      }
      var para = [], hard = false;
      while (i < lines.length && !isBlank(lines[i]) &&
             !/^#{1,6}\s+/.test(lines[i]) && !/^\s*[-*+]\s+/.test(lines[i]) &&
             !/^\s*\d+\.\s+/.test(lines[i]) && !/^\s*>\s?/.test(lines[i]) &&
             !/^\s*\|/.test(lines[i]) && !/^\s*(---+|\*\*\*+)\s*$/.test(lines[i])) {
        var cur = lines[i];
        if (/\s{2,}$/.test(cur)) hard = true;
        para.push(cur.replace(/\s+$/, ''));
        i++;
      }
      out.push('<p>' + para.map(function (x) { return inline(esc(x)); }).join(hard ? '<br>' : ' ') + '</p>');
    }
    return out.join('\n');
  }
  window.renderMarkdown = render;
})();
