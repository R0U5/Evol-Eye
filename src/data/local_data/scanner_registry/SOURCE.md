# Scanner registry provenance

Bundled, manually verified public-safety audio streams for the Radio layer's
**Public Safety** view. This is a small curated seed set (21 entries), not a
scraped directory and not a proxy.

## Policy (must hold for every entry)

- Public, non-premium HTTPS stream URL verified to resolve on the date in
  `verifiedAt` (`200` + `audio/mpeg` or `audio/aacp` on a bounded byte-range
  request, 2026-12-22). Every stream is HTTPS-only to satisfy the Radio layer's
  mixed-content/HTTPS invariant.
- No Broadcastify premium-gated static streams (`audio.broadcastify.com/{id}.mp3`
  returns 401 without premium; verified 2026-12-22) and no session-token tricks.
- No audio proxying/caching/recording by EVOL; playback is direct browser -> broadcaster.
- Per-entry license/terms evidence recorded below. If terms are unclear, omit.
- Registry grows by verified commits only, not bulk scrapes.

## Sources / verification (all checked 2026-12-22)

| id | Source / homepage | Stream URL checked | Evidence / terms note |
|---|---|---|---|
| us-ca-san-mateo-fire-control1-south | https://www.smrn.com/ | https://cast1.sql2.smrn.com/7401/ (200 audio/mpeg) | ICY: `SMCO Fire Control1` / `South Zone Fire Dispatch` / `Fire Radio`. Public SMRN cast endpoint; no auth/premium gate. Attribution: San Mateo Regional Network (SMRN) — SMCO Fire Control1. |
| us-ca-san-mateo-fire-control3-north | https://www.smrn.com/ | https://cast1.sql2.smrn.com/7402/ (200 audio/mpeg) | ICY: `SMCO Fire Control3` / `North Zone Fire Dispatch` / `Fire Radio`. Public SMRN cast endpoint; no auth. Attribution: SMRN — SMCO Fire Control3. |
| us-ca-san-mateo-fire-command31-north | https://www.smrn.com/ | https://cast1.sql2.smrn.com/7403/ (200 audio/mpeg) | ICY: `SMCO Fire Command31` / `North Zone Fire Command` / `Fire Radio`. Public SMRN cast endpoint. Attribution: SMRN — SMCO Fire Command31. |
| us-ca-san-mateo-fire-command11-south | https://www.smrn.com/ | https://cast1.sql2.smrn.com/7405/ (200 audio/mpeg) | ICY: `SMCo Fire Command11` / `South Zone Fire Dispatch` / `Fire Radio`. Public SMRN cast endpoint. Attribution: SMRN — SMCo Fire Command11. |
| us-ca-san-mateo-fire-tac15 | https://www.smrn.com/ | https://cast1.sql2.smrn.com/7406/ (200 audio/mpeg) | ICY: `SMCo Fire Tac 15` / `Fire Radio`. Public SMRN cast endpoint. Attribution: SMRN — SMCo Fire Tac 15. |
| us-ca-san-mateo-fire-control2-central | https://www.smrn.com/ | https://cast1.sql2.smrn.com/7407/ (200 audio/mpeg) | ICY: `SMCO Fire Control2` / `Central Zone Fire Dispatch` / `Fire Radio`. Public SMRN cast endpoint. Attribution: SMRN — SMCO Fire Control2. |
| us-ca-san-mateo-fire-command21-central | https://www.smrn.com/ | https://cast1.sql2.smrn.com/7408/ (200 audio/mpeg) | ICY: `SMCO Fire Command21` / `Central Zone Fire Command` / `Fire Radio`. Public SMRN cast endpoint. Attribution: SMRN — SMCO Fire Command21. |
| us-ca-san-mateo-police-dispatch1 | https://www.smrn.com/ | https://cast1.sql2.smrn.com/7415/ (200 audio/mpeg) | ICY: `smpd-1` (San Mateo Police Department dispatch relay on SMRN). Public SMRN cast endpoint. Attribution: SMRN — smpd-1. |
| us-ca-chp-amber-dispatch | https://www.smrn.com/ | https://cast1.sql2.smrn.com/7420/ (200 audio/mpeg) | ICY: `CHP Amber` (California Highway Patrol dispatch relay on SMRN). Public SMRN cast endpoint. Attribution: SMRN — CHP Amber. |
| us-ca-chp-pink-dispatch | https://www.smrn.com/ | https://cast1.sql2.smrn.com/7428/ (200 audio/mpeg) | ICY: `CHP PINK` / `chp-pink` (CHP dispatch relay on SMRN). Public SMRN cast endpoint. Attribution: SMRN — CHP PINK. |
| us-fl-flagler-county-fire-ems | https://trunkrelay.org/county/flagler-county-fl | https://trunkrelay.org/stream/flagler-county-fl.mp3 (200 audio/mpeg) | TrunkRelay public county page states free ad-free public-safety P25 relay; direct MP3, no auth observed. Attribution: TrunkRelay.org / Flagler County FL Fire & EMS. |
| us-fl-volusia-county-fire-rescue | https://trunkrelay.org/county/volusia-county-fl | https://trunkrelay.org/stream/volusia-county-fl.mp3 (200 audio/mpeg) | TrunkRelay public county page; direct MP3, no auth observed. Attribution: TrunkRelay.org / Volusia County Fire Rescue. |
| us-fl-st-johns-county-fire-rescue | https://trunkrelay.org/county/st-johns-county-fl | https://trunkrelay.org/stream/st-johns-county-fl.mp3 (200 audio/mpeg) | TrunkRelay public county page; direct MP3, no auth observed. Attribution: TrunkRelay.org / St. Johns County Fire Rescue. |
| us-fl-trunkrelay-fire-ems-aggregate | https://trunkrelay.org/ | https://trunkrelay.org/stream/florida-fire-ems.mp3 (200 audio/mpeg) | ICY/pagedescription: Live ad-free Flagler, St. Johns, and Volusia County Fire Rescue and EMS P25 radio audio. Attribution: TrunkRelay.org — Florida Fire & EMS P25 Dispatch. |
| us-pa-columbia-ecen-fire-ems | https://www.columbiascanner.org/ | https://stream.ColumbiaScanner.org/ecen-fireems (200 audio/mpeg) | Icecast `status.xsl`: East Central Emergency Network Fire and EMS, Genre `Scanner`, live 2026-12-22. Attribution: ColumbiaScanner.org — East Central Emergency Network Fire and EMS. |
| us-pa-columbia-everything-scanner | https://www.columbiascanner.org/ | https://stream.ColumbiaScanner.org/everything (200 audio/mpeg) | Icecast `status.xsl`: all Columbia County public-safety talkgroups, Genre `Scanner`. Attribution: ColumbiaScanner.org — Everything Columbia County. |
| us-pa-columbia-bloomsburg-campus | https://www.columbiascanner.org/ | https://stream.ColumbiaScanner.org/bu (200 audio/mpeg) | Icecast `status.xsl`: Commonwealth University Bloomsburg Campus DMR Trunked Radio System, Genre `Scanner`. Attribution: ColumbiaScanner.org — Commonwealth University Bloomsburg Campus. |
| us-pa-columbia-penndot-public-works | https://www.columbiascanner.org/ | https://stream.ColumbiaScanner.org/penndot-pw (200 audio/mpeg) | Icecast `status.xsl`: PennDOT and Public Works talkgroups, Genre `Scanner`. Attribution: ColumbiaScanner.org — Columbia/Montour PennDOT & Public Works. |
| us-md-ocean-city-advisory-radio | https://oceancitymd.gov/oc/departments/emergency-services/electronic-services/advisory-radio-stations/ | https://ice6.securenetsystems.net:80/WPSBLP (200 audio/aacp) | Official Town of Ocean City advisory-radio page links this public stream; government public information (not two-way dispatch). `license: public`. Attribution: Town of Ocean City, MD Advisory Radio (WPSB/WWOP). |
| au-wa-perth-fire-rescue-command | https://warsug.info/viewtopic.php?f=3&t=5454 | https://stream.warsug.info/WARSUG (200 audio/mpeg) | Icecast `status.xsl`: `Perth Western Australia Fire and Rescue Service` / `Perth Fire and Rescue command channel` / `Radio Scanner`, active 2026-12-22. Attribution: WARSUG — Perth WA Fire and Rescue Service command channel. |
| au-wa-perth-dfes-fireground | https://warsug.info/viewtopic.php?f=3&t=5454 | https://stream.warsug.info/DFES (200 audio/mpeg) | Icecast `status.xsl`: `DFES/DEC Streaming scanner`, `Nowergup DFES - Scanning`, `Radio Scanner`, active 2026-12-22. Attribution: WARSUG — DFES/DEC Streaming scanner (Perth WA). |

## Coverage gap: Canada, UK, and EU (documented, not fabricated)

The brief's target of seed entries on every continent was investigated and could
not be satisfied without violating the compliance/HTTPS rules. Records of the
2026-12-22 checks:

- **Radio Browser** (`/json/stations/search` by tag and by country code) returned
  no genuine HTTPS dispatcher streams in CA, GB, DE, NL, FR, IE, BE, or CH.
  Keyword hits were music stations whose names/tags mention "police", "fire",
  "scanner", or "999"/"112", plus Taiwan Police Broadcasting Service official
  public-affairs streams (not dispatcher audio) — all omitted as false positives.
- **Icecast YP directory** (`https://dir.xiph.org/yp.xml`, 33,602 entries)
  contained no compliant HTTPS police/fire/EMS dispatcher streams outside the
  providers listed above.
- **Netherlands**: `http://mscp2.live-streams.nl:8220/scannerptn` ("Putten local
  scanner") returns 200 `audio/mpeg` over plain HTTP only; the HTTPS upgrade
  fails (`curl` 000), so it cannot be used in the HTTPS-only Radio layer.
- **Canada / UK / EU**: no reachable free, non-premium, HTTPS dispatcher audio
  with documented attribution/terms was found. UK live emergency-service
  scanner relays are additionally constrained by Ofcom licensing; EU/US
  aggregators gate real dispatcher audio behind Broadcastify premium
  (`audio.broadcastify.com/{id}.mp3` → 401) or require session tokens.

Rather than invent entries, point at dead streams, or scrape premium feeds, the
seed ships only the 21 verified compliant streams above (US + Australia) and the
derived Public Safety view **also includes all qualifying Radio Browser directory
stations globally**, so users in uncovered countries still get directory-backed
public-safety stations where available.

## Notes

- Coordinates are station/feed service area approximations for globe placement.
- `sourceType` is `official-stream` for government/agency-hosted public info
  streams and `other` for independently operated public scanner/dispatch relays
  with a public page.
- Per-entry `license` values: `attribution-required` for community/operator
  relays (credit the named operator in `attribution` and on the station card),
  `public` for the Town of Ocean City municipal advisory stream. No entry is
  covered by this project's MIT code license.
- Re-verify all `streamUrl` values before bumping `verifiedAt`; retire entries
  that become premium-gated, redirect to another host, or stop serving audio.
