---
title: ~/whoami
layout: default
permalink: /whoami
---
{%- assign oldest = site.posts | last -%}
{%- assign title_len = site.terminal.user | append: "@" | append: site.terminal.host | size -%}
{%- assign dashes = "────────────────────────────────────────────────────────────────" -%}
{%- assign since_s = site.career_since | append: "-01" | date: "%s" -%}
{%- assign now_s = "now" | date: "%s" -%}
{%- assign years = now_s | minus: since_s | divided_by: 31557600 -%}
<div class="post-head who-head">
  <div class="line">{% include prompt.html cwd="~/whoami" %} <span class="cmd" data-text="neofetch">neofetch</span></div>
</div>
<div class="neofetch">
<pre class="art">┌────────────┐
│ &gt; _        │
│            │
│            │
└────────────┘</pre>
<div class="info">
<div class="who">{{ site.terminal.user }}<em>@</em>{{ site.terminal.host }}</div>
<div class="rule">{{ dashes | slice: 0, title_len }}</div>
<div><span class="k">Full Name:</span> {{ site.data.whoami.name }}</div>
<div><span class="k">Languages:</span> {{ site.data.whoami.languages }}</div>
<div><span class="k">Focus:</span>     {{ site.data.whoami.focus }}</div>
<div><span class="k">GitHub:</span>    <a href="https://github.com/{{ site.github }}">github.com/{{ site.github }}</a></div>
<div><span class="k">Blog:</span>      <a href="https://{{ site.data.whoami.blog }}">{{ site.data.whoami.blog }}</a> (up <span data-since="{{ oldest.date | date_to_xmlschema }}">since {{ oldest.date | date: "%Y-%m" }}</span>)</div>
<div class="palette"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
</div>
</div>
<div class="post-head who-head who-2">
  <div class="line">{% include prompt.html cwd="~/whoami" %} <span class="cmd" data-text="cat README.md">cat README.md</span></div>
</div>

<div class="post-body readme" markdown="1">
A software engineer passionate about cyber security with a security-oriented perspective. I specialize in developing offensive and defensive code in the field of cyber security, with a particularly comprehensive background in CTI. Currently, with <span data-since="{{ site.career_since }}" data-fmt="y">{{ years }}</span> years of experience, I am focused on developing integrated security solutions in my professional career

</div>
