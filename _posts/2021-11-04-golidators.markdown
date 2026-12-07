---
layout: post
title:  "golidators"
date:   2021-11-04 10:26:23 +0300
categories: projects
description: "Data validation functions and regexes for Go: domain, hashes, IP, CIDR, MAC, port, URL, UUID and credit card"
tags: golang validator validation data-validation golang-package
---
![Workflow](https://github.com/eredotpkfr/golidators/actions/workflows/go.yml/badge.svg){: width="103" height="20"} ![Go Report Card](https://goreportcard.com/badge/github.com/eredotpkfr/golidators){: width="118" height="20"} ![Go Reference](https://pkg.go.dev/badge/github.com/eredotpkfr/golidators.svg){: width="90" height="20"} ![Go Version](https://img.shields.io/github/go-mod/go-version/eredotpkfr/golidators){: width="66" height="20"} ![Release](https://img.shields.io/github/v/release/eredotpkfr/golidators){: width="94" height="20"} ![License](https://img.shields.io/badge/license-MIT-blue){: width="78" height="20"} ![Stars](https://img.shields.io/github/stars/eredotpkfr/golidators?style=social){: width="82" height="20"}
{: .badges}

<p class="links">
    <a href="#install">Install</a> • <a href="#usage">Usage</a> • <a href="https://pkg.go.dev/github.com/eredotpkfr/golidators">Doc</a> • <a href="https://www.github.com/eredotpkfr/golidators">GitHub</a>
</p>
Golidators is a golang package, it includes basic data validation functions and regexes. Also available on [pkg.go.dev](https://pkg.go.dev/github.com/eredotpkfr/golidators)

# Features
- `Domain`
- `MD5`, `SHA1`, `SHA224`, `SHA256`, `SHA512`
- `IPv4`, `IPv4CIDR`, `IPv6`, `IPv6CIDR`
- `MAC`
- `Port`
- `URL`
- `UUID`
- `CreditCard/Luhn`

# Install
{% highlight bash %}
$ go get github.com/eredotpkfr/golidators
{% endhighlight %}

# Usage
{% highlight go %}
package main

import (
    "github.com/eredotpkfr/golidators"
    "fmt"
)

func main() {
  fmt.Println(golidators.Domain("www.example.com"))
  // true
  fmt.Println(golidators.Ipv4("::1"))
  // false
  fmt.Println(golidators.Ipv6("::1"))
  // true
  fmt.Println(golidators.Url("https://www.example.com"))
  // true
  fmt.Println(golidators.Ipv4Cidr("127.0.0.1/12"))
  // true
  fmt.Println(golidators.Md5("foo/bar"))
  // false
}
{% endhighlight %}

# Contact
Blog - [erdoganyoksul.com](https://www.erdoganyoksul.com)
Mail - erdoganyoksul3@gmail.com
