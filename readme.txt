=== FluentAffiliate Connector ===
Contributors: techjewel, wpmanageninja
Tags: remote login, fluent-affiliate-connector
Requires at least: 6.0
Tested up to: 6.8
Requires PHP: 7.3
Stable tag: 1.0.2
License: GPLv2 or later
License URI: http://www.gnu.org/licenses/gpl-2.0.html

A plugin dedicated to connect a child site with track affiliate links via multiple product websites.

== Description ==
A plugin dedicated to connect a child site with track affiliate links via multiple product websites.

== Filters ==

= fluent_affiliate/send_refer_url =

Append the visitor's original external referrer to the rewritten store links as
`refer_url`, so the store can tell where a sale originated. This applies to all
traffic, whether or not an affiliate id is present.

Disabled by default, because it exposes the referring URL in outbound store
links, which are visible to the visitor. Enable it with:

`add_filter('fluent_affiliate/send_refer_url', '__return_true');`

Only the first external referrer of a visit is stored, and direct visits with no
referrer send nothing. No extra requests are made to your site either way.

== Changelog ==

= 1.0.2 =
* Fixed: the visitor's referrer URL was never reaching the store. The tracker
  sent it as `referrer` while the server read `refer`, so it was silently dropped.
* Fixed: a pageview carrying only UTM parameters wiped the stored affiliate
  attribution, causing the affiliate to lose credit from the next pageview on.
* Added: optional `refer_url` on store links via the `fluent_affiliate/send_refer_url`
  filter. Off by default.

= 1.0.1 =
* Added Auto Forward.

= 1.0.0 =
* Initial release.
