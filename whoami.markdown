---
title: ~/whoami.md
layout: whoami
permalink: /whoami
---
{%- assign oldest = site.posts | last -%}
<div class="neofetch">
<pre class="art">┌────────────┐
│ &gt; _        │
│            │
│            │
└────────────┘</pre>
<div class="info">
<div class="who">root<em>@</em>eredotpkfr</div>
<div class="rule">───────────────</div>
<div><span class="k">Blog Uptime:</span> <span id="uptime" data-since="{{ oldest.date | date_to_xmlschema }}">since {{ oldest.date | date: "%Y-%m" }}</span></div>
<div><span class="k">Projects:</span>    {{ site.posts.size }}</div>
<div><span class="k">Languages:</span>   Python, Rust, Go, C, Bash</div>
<div><span class="k">Focus:</span>       Cyber security, CTI</div>
<div><span class="k">Blog:</span>        erdoganyoksul.com</div>
</div>
</div>

A software engineer passionate about cyber security with a security-oriented perspective. I specialize in developing offensive code in the field of cyber security, particularly with a comprehensive background in CTI. Currently, with 7 years of experience, I am focused to developing integrated security solutions in my professional career

<script>
(function () {
  var el = document.getElementById("uptime");
  if (!el) return;
  var since = new Date(el.getAttribute("data-since")), now = new Date();
  if (isNaN(since)) return;
  var m = (now.getFullYear() - since.getFullYear()) * 12 + now.getMonth() - since.getMonth();
  if (now.getDate() < since.getDate()) m--;
  if (m < 0) m = 0;
  var y = Math.floor(m / 12), mo = m % 12;
  el.textContent = y + " year" + (y === 1 ? "" : "s") + ", " + mo + " month" + (mo === 1 ? "" : "s");
})();
</script>
