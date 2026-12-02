// 탑 라인 상성 데이터 (일반적인 경향 기준, 패치/숙련도에 따라 달라질 수 있음)
// counters: 이 챔피언을 상대로 "유리한" 챔피언 목록과 이유
const CHAMPS = {
  Aatrox:     { ko: "아트록스",   type: "브루저", counters: [["Fiora","W(찌르기 응수)로 Q 넉업을 받아치고, 고정 피해로 긴 교전에서 우위"],["Irelia","짧게 들어갔다 빠지는 교전으로 Q 스윗스팟을 쉽게 피함"],["Vayne","원거리 견제와 W 고정 피해, 구르기로 Q 회피"]] },
  Camille:    { ko: "카밀",       type: "결투가", counters: [["Jax","E(반격)로 카밀 E 스턴 이후 교전을 받아치고 후반 1:1 우위"],["Renekton","초반 강한 라인 압박과 짧은 교환으로 카밀 성장 억제"],["Teemo","실명으로 평타 기반 딜을 무력화, 원거리 견제"]] },
  Chogath:    { ko: "초가스",     type: "탱커",   counters: [["Vayne","W 최대 체력 비례 고정 피해로 체력 스택 무시"],["Fiora","급소 고정 피해로 탱커를 효과적으로 녹임"],["Gwen","마법 피해 + W 안개로 Q·W 견제를 회피"]] },
  Darius:     { ko: "다리우스",   type: "브루저", counters: [["Vayne","카이팅으로 패시브 중첩 기회를 주지 않음"],["Quinn","원거리 견제와 E로 거리를 벌려 근접 차단"],["Teemo","실명으로 평타·패시브 중첩 방해, 지속 견제"]] },
  DrMundo:    { ko: "문도 박사",  type: "탱커",   counters: [["Vayne","체력 비례 고정 피해로 높은 체력을 무력화"],["Fiora","급소 고정 피해 + 회복 감소 아이템과 궁극기 힐"],["Gwen","최대 체력 비례 마법 피해, 후반 탱커 상대로 강함"]] },
  Fiora:      { ko: "피오라",     type: "결투가", counters: [["Malphite","높은 방어력과 E 공속 감소로 교전 억제"],["Kennen","원거리 마법 견제와 W 기절 패시브로 접근 차단"],["Quinn","원거리 견제로 급소 공략 기회를 주지 않음"]] },
  Gangplank:  { ko: "갱플랭크",   type: "원거리", counters: [["Irelia","Q 리셋으로 빠르게 진입, 초반 올인 압박"],["Renekton","초반 강한 압박으로 갱플의 약한 초반을 공략"],["Jax","Q로 붙고 E로 평타를 받아내며 화약통 콤보 전에 교전"]] },
  Garen:      { ko: "가렌",       type: "브루저", counters: [["Vayne","카이팅과 W 고정 피해로 가렌의 탱킹을 무시"],["Quinn","원거리 견제로 패시브 회복을 끊고 접근을 차단"],["Kayle","원거리 평타 견제와 W 이동속도로 Q 진입 회피"]] },
  Gnar:       { ko: "나르",       type: "원거리", counters: [["Irelia","Q 리셋 진입으로 미니 나르 견제를 무시하고 올인"],["Riven","높은 기동성으로 짧은 교환에서 우위"],["Malphite","방어력과 궁극기로 메가 나르 교전을 상쇄"]] },
  Gwen:       { ko: "그웬",       type: "결투가", counters: [["Riven","빠른 콤보로 안개(W) 진입 전 순간 피해"],["Irelia","짧은 교전 반복과 E 기절로 안개 활용 방해"],["Renekton","초반 강한 라인 압박으로 그웬의 약한 초반을 공략"]] },
  Illaoi:     { ko: "일라오이",   type: "브루저", counters: [["Vayne","원거리 카이팅으로 촉수 범위 밖에서 교전"],["Quinn","원거리 견제와 E 이탈로 궁극기 교전 회피"],["Gwen","W 안개로 일라오이 궁극기 교전을 무력화"]] },
  Irelia:     { ko: "이렐리아",   type: "결투가", counters: [["Jax","E 반격으로 이렐리아 평타를 무력화, 후반 1:1 우위"],["Malphite","높은 방어력과 E 공속 감소로 패시브 교전 억제"],["Sett","W 한방 피해와 E 기절로 패시브 중첩 교전을 역전"]] },
  Jax:        { ko: "잭스",       type: "결투가", counters: [["Malphite","E 공속 감소와 방어력으로 잭스의 평타 딜 억제"],["Kennen","원거리 마법 견제로 E 반격을 쓸모없게 만듦"],["Teemo","실명으로 평타 무력화, 원거리 견제"]] },
  Jayce:      { ko: "제이스",     type: "원거리", counters: [["Malphite","방어력으로 포크 피해 감소, 궁극기 진입"],["Renekton","강한 진입과 유지력으로 견제를 버티고 올인"],["Irelia","Q 리셋 진입으로 거리 유지를 무너뜨림"]] },
  Kayle:      { ko: "케일",       type: "원거리", counters: [["Renekton","케일의 약한 초반(1~11레벨)을 강하게 압박"],["Darius","초반 근접 교전에서 압도, 패시브 출혈"],["Irelia","Q 리셋 진입으로 초반 올인 압박"]] },
  Kennen:     { ko: "케넨",       type: "원거리", counters: [["Irelia","Q 리셋 진입과 W 피해 감소로 견제 이후 올인"],["Renekton","E 진입 + W 기절로 짧고 강한 교환"]] },
  KSante:     { ko: "크산테",     type: "탱커",   counters: [["Vayne","체력 비례 고정 피해와 카이팅"],["Fiora","급소 고정 피해, W로 크산테 CC를 받아침"],["Gwen","체력 비례 마법 피해, 안개로 CC 회피"]] },
  Malphite:   { ko: "말파이트",   type: "탱커",   counters: [["Mordekaiser","마법 피해로 방어력 무시, 궁극기로 1:1 고립"],["Gwen","체력 비례 마법 피해로 탱커 상대로 강함"],["Kennen","원거리 마법 견제로 패시브 보호막을 계속 깎음"]] },
  Mordekaiser:{ ko: "모데카이저", type: "브루저", counters: [["Vayne","카이팅으로 Q·E를 피하며 지속 딜"],["Quinn","원거리 견제와 E 이탈로 근접 교전 회피"],["Fiora","W로 E 끌어오기를 받아치고 궁 안 1:1에서 강함"]] },
  Nasus:      { ko: "나서스",     type: "브루저", counters: [["Darius","초반 강한 압박으로 Q 스택 쌓기를 방해"],["Teemo","원거리 견제와 실명으로 Q 막타 방해"],["Quinn","원거리 견제로 나서스 파밍을 방해"]] },
  Ornn:       { ko: "오른",       type: "탱커",   counters: [["Vayne","체력 비례 고정 피해로 탱커를 녹임"],["Fiora","급소 고정 피해, W로 오른 CC 받아치기"],["Mordekaiser","마법 피해로 방어력 무시, 궁극기로 고립"]] },
  Quinn:      { ko: "퀸",         type: "원거리", counters: [["Malphite","Q 둔화 견제와 방어력, 궁극기 진입"],["Jayce","원거리 포크 대결에서 우위"]] },
  Renekton:   { ko: "레넥톤",     type: "브루저", counters: [["Quinn","원거리 견제와 E로 레넥톤 진입 차단"],["Vayne","카이팅과 E 벽꿍으로 진입 대응"],["Teemo","실명으로 평타 무력화, 분노 수급 방해"]] },
  Riven:      { ko: "리븐",       type: "결투가", counters: [["Renekton","E 진입 + W 기절, 강한 초반 교환"],["Malphite","높은 방어력과 공속 감소로 리븐 딜 억제"],["Jax","E 반격으로 Q 연속 공격을 받아치고 기절"]] },
  Sett:       { ko: "세트",       type: "브루저", counters: [["Quinn","원거리 견제로 근접 교전 기회를 주지 않음"],["Teemo","실명과 카이팅으로 근접 교전 억제"],["Gwen","W 안개로 세트 W·궁극기를 회피"]] },
  Shen:       { ko: "쉔",         type: "탱커",   counters: [["Mordekaiser","마법 피해와 궁극기로 쉔 텔레포트·궁 차단"],["Gwen","체력 비례 마법 피해로 탱커 상대로 강함"],["Illaoi","촉수 지속 딜로 쉔의 짧은 교환 패턴을 상쇄"]] },
  Sion:       { ko: "사이온",     type: "탱커",   counters: [["Vayne","체력 비례 고정 피해로 높은 체력 무력화"],["Fiora","급소 고정 피해와 W로 Q 차지 받아치기"],["Gwen","체력 비례 마법 피해, 안개로 CC 회피"]] },
  Teemo:      { ko: "티모",       type: "원거리", counters: [["Irelia","Q 리셋 진입으로 거리를 단숨에 좁힘"],["Malphite","Q 견제와 방어력으로 실명 무력화"]] },
  Tryndamere: { ko: "트린다미어", type: "결투가", counters: [["Malphite","방어력과 E 공속 감소로 치명타 딜 억제"],["Teemo","실명으로 평타 완전 무력화"],["Jax","E 반격으로 평타를 받아치고 기절"]] },
  Urgot:      { ko: "우르곳",     type: "브루저", counters: [["Vayne","카이팅과 고정 피해, E로 끌어오기 대응"],["Gwen","안개로 W 지속 사격 회피, 체력 비례 피해"],["Quinn","원거리 견제로 W 사거리 밖에서 교전"]] },
  Vayne:      { ko: "베인",       type: "원거리", counters: [["Malphite","Q 둔화 · 궁 진입 + 높은 방어력"],["Kennen","원거리 마법 견제와 W 기절 패시브로 순간 제압"]] },
  Volibear:   { ko: "볼리베어",   type: "브루저", counters: [["Vayne","카이팅과 E 벽꿍으로 진입 대응"],["Quinn","원거리 견제와 E로 진입 차단"],["Gwen","안개로 볼리베어 CC 회피, 체력 비례 피해"]] },
  Yone:       { ko: "요네",       type: "결투가", counters: [["Renekton","초반 강한 라인 압박으로 요네 성장 억제"],["Malphite","방어력으로 치명타 딜 감소, 궁극기 이니시"],["Jax","E 반격으로 평타 무력화 후 기절"]] },
  Yorick:     { ko: "요릭",       type: "브루저", counters: [["Irelia","구울을 처치하며 Q 리셋으로 빠르게 진입"],["Riven","광역 피해로 구울과 처녀를 빠르게 정리"]] },
};

// 팀 조합 계산용 챔피언 프로필 (전 챔피언)
// 형식: 이름 e f s c d — e=이니시(0~3) f=탱킹/앞라인(0~3) s=사이드 운영(0~3) c=CC(0~3) d=주 피해(A=물리, P=마법, M=혼합)
const PROFILE_RAW = `
Aatrox 1112A Ahri 1012P Akali 1021P Akshan 0020A Alistar 3303P Ambessa 2121A Amumu 3303P Anivia 0002P
Annie 2003P Aphelios 0001A Ashe 2002A AurelionSol 0001P Aurora 1012P Azir 2002P Bard 2002P Belveth 0121A
Blitzcrank 2102P Brand 0001P Braum 1302P Briar 2101A Caitlyn 0011A Camille 2032A Cassiopeia 0002P Chogath 1303P
Corki 0000M Darius 1221A Diana 3102P Draven 0001A DrMundo 0321A Ekko 1012P Elise 1001P Evelynn 0001P
Ezreal 0000M Fiddlesticks 3002P Fiora 0031A Fizz 1011P Galio 3203P Gangplank 0021A Garen 0221A Gnar 2213A
Gragas 2202P Graves 0100A Gwen 0030P Hecarim 3202A Heimerdinger 0011P Hwei 1002P Illaoi 0131A Irelia 1032A
Ivern 0002P Janna 0002P JarvanIV 3202A Jax 1132M Jayce 0011A Jhin 0001A Jinx 0001A Kaisa 1000M
Kalista 1001A Karma 0001P Karthus 0000P Kassadin 1021P Katarina 1000P Kayle 0021M Kayn 1101A Kennen 3013P
Khazix 0000A Kindred 0001A Kled 3211A KogMaw 0001M KSante 2313A Leblanc 0011P LeeSin 2102A Leona 3303P
Lillia 2002P Lissandra 3103P Lucian 0000A Lulu 0002P Lux 0002P Malphite 3303P Malzahar 1002P Maokai 3303P
MasterYi 0020A Mel 0001P Milio 0001P MissFortune 0001A MonkeyKing 3212A Mordekaiser 0121P Morgana 1003P Naafiri 1010A
Nami 1002P Nasus 0231A Nautilus 3303P Neeko 3003P Nidalee 0000P Nilah 1001A Nocturne 2111A Nunu 2302P
Olaf 1210A Orianna 2003P Ornn 3303M Pantheon 2112A Poppy 2313A Pyke 2002A Qiyana 2012A Quinn 0031A
Rakan 3103P Rammus 3303P RekSai 2202A Rell 3303P Renata 0002P Renekton 1111A Rengar 1001A Riven 1022A
Rumble 2102P Ryze 0011P Samira 1001A Sejuani 3303P Senna 0001A Seraphine 2003P Sett 2212A Shaco 0011M
Shen 2322M Shyvana 1201M Singed 1212P Sion 3313A Sivir 0010A Skarner 3303A Smolder 0000M Sona 1002P
Soraka 0001P Swain 2202P Sylas 1111P Syndra 0002P TahmKench 1312P Taliyah 1002P Talon 0020A Taric 1303P
Teemo 0021P Thresh 2103P Tristana 0010A Trundle 1221A Tryndamere 0030A TwistedFate 1011M Twitch 0000A Udyr 1221M
Urgot 0212A Varus 2002M Vayne 0031A Veigar 1003P Velkoz 0001P Vex 2002P Vi 3202A Viego 1100A
Viktor 0001P Vladimir 1110P Volibear 2212M Warwick 2212M Xayah 0001A Xerath 0001P XinZhao 2202A Yasuo 2022A
Yone 2023M Yorick 0031A Yuumi 0001P Zac 3303P Zed 0020A Zeri 0000A Ziggs 0010P Zilean 0002P Zoe 0001P Zyra 1002P`;
const PROFILE = {};
for (const tok of PROFILE_RAW.trim().split(/\s+/).reduce((a, x, i, arr) => (i % 2 ? a : a.concat([[x, arr[i + 1]]])), [])) {
  const [id, v] = tok;
  PROFILE[id] = { e: +v[0], f: +v[1], s: +v[2], c: +v[3], d: v[4] };
}
// 탱커 처리 특화 탑 챔피언
const SHRED = new Set(["Fiora", "Gwen", "Vayne", "Mordekaiser"]);
