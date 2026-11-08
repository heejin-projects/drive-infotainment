<template>
<svg class="demo-map" viewBox="0 0 800 470" preserveAspectRatio="xMidYMid slice" role="img" aria-label="서울 강남 일대 데모 지도">
<defs>
<pattern id="blocks" width="74" height="57" patternUnits="userSpaceOnUse" patternTransform="rotate(-10)">
<rect width="74" height="57" fill="#202a2e">
</rect>
<rect x="5" y="5" width="58" height="42" rx="3" fill="#253035" stroke="#2a373b">
</rect>
<path d="M0 53H74M69 0V57" stroke="#344044" stroke-width="4">
</path>
</pattern>
<radialGradient id="mapshade">
<stop stop-color="#122529" stop-opacity="0">
</stop>
<stop offset="1" stop-color="#102025" stop-opacity=".32">
</stop>
</radialGradient>
</defs>
<rect width="800" height="470" fill="#202b2f">
</rect>
<g transform="translate(400 235) scale(1) translate(-400 -235)">
<rect x="-500" y="-500" width="1800" height="1470" fill="url(#blocks)">
</rect>
<path d="M-60 45C120 58 150 212 305 192S574 147 670 58S797 40 870 75" stroke="#17272e" stroke-width="90" fill="none">
</path>
<path d="M-60 45C120 58 150 212 305 192S574 147 670 58S797 40 870 75" stroke="#243c46" stroke-width="63" fill="none">
</path>
<path d="m397 105 70-51 98 37-38 52-100 1zM104 226l55 19 41 58-77 19-55-37z" fill="#2b443a">
</path>
<g stroke="#495559" stroke-width="9" fill="none">
<path d="M-10 358 812 237M111 470 322-20M391 490 416 280 525-20M646 490 601 310 728 0M-20 98l375 125 460 127">
</path>
<path d="M-10 407 800 442M220 482 267 250 342 30" stroke-width="6">
</path>
</g>
<g stroke="#5a6669" stroke-width="2" fill="none" opacity=".55">
<path d="M-10 358 812 237M111 470 322-20M391 490 416 280 525-20M646 490 601 310 728 0M-20 98l375 125 460 127">
</path>
</g>
<g fill="#869599" font-size="12" font-family="Arial,sans-serif" text-anchor="middle">
<text x="187" y="72">용산구</text>
<text x="348" y="61">성동구</text>
<text x="671" y="110">성수동</text>
<text x="231" y="262">압구정동</text>
<text x="537" y="283">청담동</text>
<text x="362" y="361">논현동</text>
<text x="710" y="408">삼성동</text>
<text x="143" y="412">서초구</text>
<text x="528" y="421">역삼동</text>
<text x="385" y="169" fill="#78949e" letter-spacing="6">한 강</text>
<text x="483" y="107" fill="#8fa99a">서울숲</text>
<text x="164" y="305" fill="#8fa99a">반포한강공원</text>
</g>
<g fill="#3d4b50" stroke="#627176">
<rect x="518" y="316" width="31" height="18" rx="4">
</rect>
<rect x="305" y="240" width="31" height="18" rx="4">
</rect>
</g>
<g fill="#bfcccc" font-size="10" text-anchor="middle">
<text x="533" y="329">50</text>
<text x="320" y="253">3</text>
</g>
<circle cx="452" cy="291" r="37" fill="#8bddd0" opacity=".07">
</circle>
<circle cx="452" cy="291" r="23" fill="#8bddd0" opacity=".15">
</circle>
<circle cx="452" cy="291" r="13" fill="#243d40" stroke="#8bddd0" stroke-width="2">
</circle>
<path d="m452 280 7 17-7-4-7 4z" fill="#8bddd0">
</path>
</g>
<rect width="800" height="470" fill="url(#mapshade)" pointer-events="none">
</rect>
</svg>
</template>
