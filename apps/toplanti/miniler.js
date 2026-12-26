/* Çatı Katı • özgün 32 × 48 piksel karakterler. Pozlar aynı iskelette yumuşatılır, renkler karıştırılmaz. */
window.MiniCast=(()=>{
"use strict"
const plain=false
const people=[{"grid":["................................","................................","..............eeeeee............","...........eeffffffffe..........",".........eefffffffffffee........","........eeffffffffffffffe.......",".......eeffffffffffffffff.......","......effffffffffffefffffe......","......effffggffeeeeffffgffe.....","....eeffggfffeeeeefeffffffee....","...eefffeeeffeeeeefffeeeefee....","....deeddeeeeedeeeeffedeeeee....",".....edccddeeecddeeeedcdeeed....","....deddcchcdeycddeedcyycddd....","...deedccnxncdx1000dcc100cdd....","....ddccdyyxndyyC0yyyyyC0bcd....","......ccnxnxncyy10yyyyy10b.c....",".......bcnjxnxxyyyyyyxyyx.......","......ccbbkhhnxyyyyyyyyyy.......",".....bbbbcib..nxxyyyyyyyx.......",".........ab...B67BCBBxxn........",".............DC667sj67B.........","...........67EDC66r6BCD6........","..........778BDCCCjDDDC76.......",".........7787BDC7BDBCCB676......",".........7876CDDC6BDCCB577......","........6776BCDDCBBDCCB5677.....","........6775BCCCDijCCCB.676.....",".......6776.BCCCCBBCCCB.567.....",".......5ki5.BDCCCijCDCB.iki.....",".......BCCB2BCCCBBBBCBB2BCB.....",".......BCCBBCBAAAjkjABBABCB.....",".......BCCBBBAABBBABBAAABCB.....",".......BBBAACA32333322BABBA.....",".......ABA2BA2333333322AAB......","..........244432....13333.......","..........233332....12233.......","...........22221....11222.......","..........1C67CB....1BC76B......","..........1AABA1....1ABAA1......","..........1BBCC1....1BBBB1......","..........1BCji1....1BBij1......","..........1BBCA1....1BBBB1......","..........1CBBCB....1BCBBBA.....",".........1BCDCBBB...1BCCCDDBB...",".........1AAAAAA1...1AAAAAAA1...","................................","................................"],"p":{"0":"160f26","1":"282139","2":"40354c","3":"5c5167","4":"81748a","5":"ada6ac","6":"e6dccb","7":"fff2d8","8":"fffff1","i":"de9951","j":"ffd664","k":"fff69b","r":"852946","s":"c64150","t":"ed6354","u":"ff9371","o":"1d4c59","p":"247877","q":"3cb3a1","v":"84efd0","w":"d4ffdf","a":"65617e","b":"8c86a0","c":"b6afbb","d":"d8d0cd","e":"f1e7da","f":"fff5e6","g":"fffff7","A":"301b31","B":"4e283f","C":"6b3550","D":"924963","E":"b46474","F":"e18c88","G":"ffb497","h":"994958","n":"d6745a","x":"f39a65","y":"ffc486","z":"ffdb9d"},"n":"Ayaz","b":0,"id":0},{"grid":["................................","................................","...........c..cc.......c........","........cccbdcddcc...bcb........","........bbcccccddddcccbbc.......","......cbcdddddcccccddcdccb......",".......dddddcccccccccccdccc.....",".....cddcccccbbccdeeddccccc.....","....cccccbbbbbbcd67feccccccb....","....ccbbbbbbbbbd676edbcccbcb....","...bbbbcccccbbde65dcbcccbbbcbb..","..bbcccccbbbbbd65ccbbccbbbbbb...","....bbbbbbbbbc5dbbbbccbaabbbb...","....bbbbbabbbcdbaabccbbbababb...","...bbbcbanabbcb1000yyy100aaab...","..bbbcbbnyyabbbys0yyyyys0a..b...","....bbabnxnxabay10yyyyy10a......","...babaaan5xnaxyyyyyyxyyx.......",".....abbaa7hhnxyyyyhnyyyy.......","....abbaaa....nxxyyyyyyyx.......",".......aa..33332nnxxxxxn........","..........456654hnnx4432........",".........CD5667776776641........","........CDED5355554453CD........",".......CDEDDBb457664aCCD........",".......DEDDCBb4k7641aCDCD.......","......DEDDCBBb457661aDCCDD......","......DDDCCBBb45765jaCDCCD......","......CjjDCBab3j7654aCCBCD......","......CCCCB1Cb346554aCCBBB......","......BBCCB1Ca355554aCBAA1......",".......aaab0Ba222222aBcAAA......",".......7756dBB1aaij1aAc655......",".......255bcABbbccbbbac322......","........11ccAcbbcbbbbac11.......","........bdbbbbaa...abbbbb.......","........bbcaccb....abbbccb......","........bcdcccb....abcddcb......",".........bcccb.....abcccb.......",".........abbbb......abbbb.......",".........aCCCa......aCCCa.......",".........a7776......a6776.......","........a1bcb11....a1bbcb1......","........1EEDb677...1DECbb677....",".......1DCC566666..BCC5556666...",".......1666666661..1666666661...","................................","................................"],"p":{"0":"160f26","1":"282139","2":"40354c","3":"5c5167","4":"81748a","5":"ada6ac","6":"e6dccb","7":"fff2d8","8":"fffff1","i":"de9951","j":"ffd664","k":"fff69b","r":"852946","s":"c64150","t":"ed6354","u":"ff9371","o":"1d4c59","p":"247877","q":"3cb3a1","v":"84efd0","w":"d4ffdf","a":"171429","b":"24213a","c":"353250","d":"514a68","e":"73637c","f":"9f8c95","g":"c2acaa","A":"421831","B":"732139","C":"a73140","D":"d54846","E":"fa6851","F":"ff8a63","G":"ffbc79","h":"873b49","n":"bb5746","x":"e37c52","y":"ffad6f","z":"ffd28a"},"n":"Kuzey","b":1,"id":1},{"grid":["................................","................................","...............eeeeee...........","............eefffffffee.........","..........eeffeeffffffffff......",".........eeefeeefggfffeeffe.....","........eeeeeeeeefeffeeefffe....","........deeeeffeeeeeeeeeefeee...",".......ddeeefefeeeefffeeeeedee..",".......ddeeeeeeeeeffeeedeeedde..",".......dddedeeeeeffeeddddedddd..",".......dddeddeeeffeedddccddcdd..","......bcccdddeeeeddccbbccddc....",".....bcjicdddeeedccbyyybccb.....","....bcckincddedc1000yy100bb.....","....bddinycdeeccyp0yyyyp0bb.....","...bcddbnxcdddbxy10yyyy10b......","...bcdddbncjdcbyyyyyyxyyxb......","..bcdedcabckcbxyyyyxxyyyy.......","..bcedcccbciconxxyyyyyyyx.......","..bddccbb.ccqqqvnnxxxxxnB.......","..bedccb.obqvvqqhnnxppBBA.......","..cedccbopqqpqvvvvqqqqqoBB......","..cedccbpqppppqqqqjkppoCBB......","..cddccbppoBBCCCABioioBCBA......","..ccddccboDCCABBBABiBBBABBA.....","...bccdccbDCCABCCABqBBBABCB.....","...bcccdcbCBAABBBCCBBBB.qpo.....","....bbcdccqpoABCCBBBBBB.BCB.....",".....bccdcCBAqqqqqppooBBBBA.....",".....obcccBAAppppppopoBBBBA.....",".....obcccABAooiikooooBBBB......",".....bccbAAA.CCBBACCBBABBA......",".....bbAAABBBBCBBAACBBBBCA......","........CCBAABCCA..ABBABBB......","........BBAA1BCCB..ABCBAAB......","........BBA..BBBB..ABBBAAB......",".......BBA...ABBA..ABBA..BB.....",".......BA...AABBA..ABBA...B.....",".......A...BjqiAA.AiqjBB........","...........ABBBAA.ABBBBB........","...........ABBBAA.ABBBBB........","............AABCBA.AABBCB.......","............ACBBCB.ABBBCCC......","...........BBBCDDC.ABBBCDCCB....","...........AAAAAAA.AAAAAAAAA....","................................","................................"],"p":{"0":"160f26","1":"282139","2":"40354c","3":"5c5167","4":"81748a","5":"ada6ac","6":"e6dccb","7":"fff2d8","8":"fffff1","i":"de9951","j":"ffd664","k":"fff69b","r":"852946","s":"c64150","t":"ed6354","u":"ff9371","o":"1d4c59","p":"247877","q":"3cb3a1","v":"84efd0","w":"d4ffdf","a":"27435a","b":"336072","c":"4b8791","d":"75b2ad","e":"9cdbca","f":"ccf6df","g":"f1ffe8","A":"151930","B":"1e2941","C":"2b4151","D":"446065","E":"638178","F":"88aba0","G":"a9c5ae","h":"994455","n":"c46555","x":"ef956d","y":"ffc292","z":"ffe3af"},"n":"Duru","b":2,"id":2},{"grid":["................................","................................","............dc.d....dd..........","..........ddeeccddddecc.........","........ccddeeeeeeddcccdc.......","........ccddeefeedccccdddc......",".......cedeeeedddeedddccdd......","......cddccaaaaaaaaaaaaaab......",".....aBBaajjjiaaaijjjaaaBBb.....",".....aAAai276oiaio67o2iaaAa.....",".....aBAai6po2iaio6po2iaAAb.....","....ccbcabio2iBABi22iBabcbb.....","......cccbaiiaaccaiiaaccbcb.....",".....cbccbbcccddcbccdcbbbbb.....","....cccbbnabcbb1000yxy100ab.....",".....bbbnyyxabyyC0yyyyyC0ab.....","......bbnxnxnbyy10yyyyy10aa.....",".....bbbbnxxixxyyyyyyxyyxa......","....bbaabcnhjnxyyyhhxyyyy.......",".......abbaa.Bnxxyyyyyyyx.......","........aba.6777nnxxxxxn........","...........778777xxy7666........","..........D67766BqvB67CDD.......",".........DE566BBBonBABADE.......","........DEEDCCCCCjiABACCDD......","........DEEDCDBBC5ABADBCDE......","........FEECCDBBCABACDBCDE......","........EEFBCDCCABACCDB.CD......","........EEDBCDCAkABCCDB.BC......","........DCCBBDABA5BCCDB.BB......","........766BAABABAAABBB266......","........AABDDDBA6AAAA6C3AB......","........AADDEFDA66666664AB......","........AABBiBBA33332223AA......",".........ACDCDCA1..123332.......",".........2AAAAA2....23332.......",".........234332.....12332.......",".........233322.....12222.......",".........122221.....11221.......",".........AFEFCA.....ACEEC.......",".........ABBBA1.....ABCCC.......",".........ABBBCA.....ABBBB.......",".........AjkiAA.....ACjjBA......",".........ACBCAB.....ABABBCB.....","........ACDCCCCA....ABBCDDCC....","........AAAAAAA1....AAAAAAA1....","................................","................................"],"p":{"0":"160f26","1":"282139","2":"40354c","3":"5c5167","4":"81748a","5":"ada6ac","6":"e6dccb","7":"fff2d8","8":"fffff1","i":"de9951","j":"ffd664","k":"fff69b","r":"852946","s":"c64150","t":"ed6354","u":"ff9371","o":"1d4c59","p":"247877","q":"3cb3a1","v":"84efd0","w":"d4ffdf","a":"391f32","b":"5e2b33","c":"884138","d":"ab5740","e":"d67d4d","f":"f09e5c","g":"ffc177","A":"332337","B":"553037","C":"773e34","D":"a15934","E":"c77c3b","F":"e4a252","G":"ffb859","h":"813540","n":"ae4b40","x":"d87046","y":"f39d5d","z":"ffc778"},"n":"Rüzgâr","b":3,"id":3},{"grid":["................................","....7.....................7.....","....k7.....c..cc.......c.7k.....","....ij7.cccbdcddcc...bcb7ji.....","....BijjbbcccccddddcccbjjiB.....","....ABiiedddddcccccddceiBA......",".....ABcddddccccccccccdcAcc.....",".....cddcccccbbccdeeddccccc.....","....cccccbbbbbbcd67feccccccb....","....ccbbbbbbbbbd676edbcccbcb....","...bbbbcccccbbde65dcbcccbbbcbb..","..bbcccccbbbbbd65ccbbccbbbbbb...","....bbbbbbbbbc5dbbbbccbaabbbb...","....bbbbbabbbcdbaabccbbbababb...","...bbbcbanabbcb1000yyy100aaab...","..bbbcbbnyyabbbys0yyyyys0a..b...","....bbabnxnxabay10yyyyy10a......","...babaaanjxnaxyyyyyyxyyx.......",".....abbaashhnxyyyyhnyyyy.......","....abbaaai...nxxyyyyyyyx.......",".........12.stttssssBxxn........","...........tsrrsssttssB.........","...........rrsrrrsssrCD6........","..........7rsBDCCCjDDDC76.......",".........7787BDC7BDBCCB676......",".........7876CDDC6BDCCB577......","........6776BCDDCBBDCCB5677.....","........6775BCCCDijCCCB.676.....",".......6776.BCCCCBBCCCB.567.....",".......5ki5.BDCCCijCDCB.iki.....",".......BCCB2BCCCBBBBCBB2BCB.....",".......BCCBBCBAAAjkjABBABCB.....",".......BCCBBBAABBBABBAAABCB.....",".......BBBAACA32333322BABBA.....",".......ABA2BA2333333322AAB......","..........244432....13333.......","..........233332....12233.......","...........22221....11222.......","..........1C67CB....1BC76B......","..........1AABA1....1ABAA1......","..........1BBCC1....1BBBB1......","..........1BCji1....1BBij1......","..........1BBCA1....1BBBB1......","..........1CBBCB....1BCBBBA.....",".........1BCDCBBB...1BCCCDDBB...",".........1AAAAAA1...1AAAAAAA1...","................................","................................"],"p":{"0":"160f26","1":"282139","2":"40354c","3":"5c5167","4":"81748a","5":"ada6ac","6":"e6dccb","7":"fff2d8","8":"fffff1","i":"de9951","j":"ffd664","k":"fff69b","r":"852946","s":"c64150","t":"ed6354","u":"ff9371","o":"1d4c59","p":"247877","q":"3cb3a1","v":"84efd0","w":"d4ffdf","a":"461e32","b":"752541","c":"9e2f47","d":"d5444d","e":"f36550","f":"ff9673","g":"ffd7a4","A":"16142a","B":"272239","C":"393250","D":"51476c","E":"695981","F":"9689bb","G":"c3c3ec","h":"813540","n":"ae4b40","x":"d87046","y":"f39d5d","z":"ffc778"},"n":"Alaz","b":0,"id":4},{"grid":["................................","................................","..............eeeeee............","...........eeffffffffe...deee...","...deed..eefffffffffffeedeffed..","..effeddeeffffffffffffffddeeedc.",".defeeedcfffffffffffffffcdddcc..",".dddeeddcffffffffffefffffccbba..",".cdddcbbbffggffeeeeffffgffe.....",".bcccttsjgfffeeeeefeffffffee....","..bbbssrieeffeeeeefffeeeefee....","....deerdeeeeedeeeeffedeeeee....",".....etscddeeecddeeeedcdeeed....","....deddcchcdeycddeedcyycddd....","...deedccnddcdx1000dcc100cdd....","....ddccdyddcdyyr0yyyyyr0bcd....","......ccnxddccyy10yyyyy10b.c....",".......bcncdbxxyyyyyyxyyx.......","......ccbbcbcnxyyyyyyyyyy.......",".....bbbbcbc..nxxyyyyyyyx.......","..........b3qqqvnnxxxxxnB.......",".........o2qvvqqhnnxppBBA.......","........opqqpqvvvvqqqqqoBB......","........pqppppqqqqjkppoCBB......","........ppoBBCCCABioioBCBA......",".........oDCCABBBABiBBBABBA.....",".........2DCCABCCABqBBBABCB.....",".........2CBAABBBCCBBBB.qpo.....",".........3qpoABCCBBBBBB.BCB.....",".........3CBAqqqqqppooBBBBA.....",".....o...3BAAppppppopoBBBBA.....",".....o...3ABAooiikooooBBBB......",".........AAA.CCBBACCBBABBA......",".......AAABBBBCBBAACBBBBCA......","........CCBAABCCA..ABBABBB......","........BBAA1BCCB..ABCBAAB......","........BBA..BBBB..ABBBAAB......",".......BBA...ABBA..ABBA..BB.....",".......BA...AABBA..ABBA...B.....",".......A...BjqiAA.AiqjBB........","...........ABBBAA.ABBBBB........","...........ABBBAA.ABBBBB........","............AABCBA.AABBCB.......","............ACBBCB.ABBBCCC......","...........BBBCDDC.ABBBCDCCB....","...........AAAAAAA.AAAAAAAAA....","................................","................................"],"p":{"0":"160f26","1":"282139","2":"40354c","3":"5c5167","4":"81748a","5":"ada6ac","6":"e6dccb","7":"fff2d8","8":"fffff1","i":"de9951","j":"ffd664","k":"fff69b","r":"852946","s":"c64150","t":"ed6354","u":"ff9371","o":"1d4c59","p":"247877","q":"3cb3a1","v":"84efd0","w":"d4ffdf","a":"311e47","b":"543569","c":"82509c","d":"a874ce","e":"cda3f6","f":"f3d7ff","g":"fff1ff","A":"16142a","B":"272239","C":"393250","D":"51476c","E":"695981","F":"9689bb","G":"c3c3ec","h":"994455","n":"c46555","x":"ef956d","y":"ffc292","z":"ffe3af"},"n":"Lila","b":2,"id":5},{"grid":["................................","...........FFFFFF...............","........DDEEEEEEDDDD...c........","......DDDEEEEDDCDDDDDDcb........",".....CDDEEEDDCCCCCCDDDDbc.......","....CCDEEEDCCCCCCCCCDDDCcb......","....CCDDDCCCCCCCCC77CCCBccc.....","...BCCDDCCCCCCCCC7CC7CCCBcc.....","...BBBCCCCCCCCCCC7777CCCCccb....","...BBBBAAAAAABBBBBBBBBBBBBBB....","...BAAAABBBBBBCCCDDDDDDDDDDDDD..","..bbAAbbbbbbaaaaaaBBBBBBBBBBBB..","....bbbbbbbbbc5dbbbbccbaabbbb...","....bbbbbabbbcdbaabccbbbababb...","...bbbcbanabbcb1000yyy100aaab...","..bbbcbbnyyabbbys0yyyyys0a..b...","....bbabnxnxabay10yyyyy10a......","...babaaan5xnaxyyyyyyxyyx.......",".....abbaa7hhnxyyyyhnyyyy.......","....abbaaa....nxxyyyyyyyx.......","........121.6777nnxxxxxn........","...........778777xxy7666........","..........D67766Bq6qv7CDD.......",".........DE566BBBonqvBADE.......","........DEEDCCCCCjiABACCDD......","........DEEDCDBBC5ABADBCDE......","........FEECCDBBCABACDBCDE......","........EEFBCDCCABACCDB.CD......","........EEDBCDCAkABCCDB.BC......","........DCCBBDABA5BCCDB.BB......","........766BAABABAAABBB266......","........AABDDDBA6AAAA6C3AB......","........AADDEFDA66666664AB......","........AABBiBBA33332223AA......",".........ACDCDCA1..123332.......",".........2AAAAA2....23332.......",".........234332.....12332.......",".........233322.....12222.......",".........122221.....11221.......",".........AFEFCA.....ACEEC.......",".........ABBBA1.....ABCCC.......",".........ABBBCA.....ABBBB.......",".........AjkiAA.....ACjjBA......",".........ACBCAB.....ABABBCB.....","........ACDCCCCA....ABBCDDCC....","........AAAAAAA1....AAAAAAA1....","................................","................................"],"p":{"0":"160f26","1":"282139","2":"40354c","3":"5c5167","4":"81748a","5":"ada6ac","6":"e6dccb","7":"fff2d8","8":"fffff1","i":"de9951","j":"ffd664","k":"fff69b","r":"852946","s":"c64150","t":"ed6354","u":"ff9371","o":"1d4c59","p":"247877","q":"3cb3a1","v":"84efd0","w":"d4ffdf","a":"16142a","b":"272239","c":"393250","d":"51476c","e":"695981","f":"9689bb","g":"c3c3ec","A":"191b34","B":"242747","C":"394977","D":"5279bd","E":"68ace8","F":"98e0fc","G":"defdff","h":"873b49","n":"bb5746","x":"e37c52","y":"ffad6f","z":"ffd28a"},"n":"Ege","b":3,"id":6},{"grid":["................................","................................","...............eeeeee...........","............eefffffffee.........","..........eeffeeffffffffff......",".........eeefeeefggfffeeffe.....","........eeeeeeeeefeffeeefffe....","........deeeeffeeeeeeeeeefeee...",".......ddeeefefeeeefffeeeeedee..",".......ddeeeeeeeeeffeeedeeedde..",".......dddedeeeeeffeeddddedddd..",".......dddeddeeeffeedddccddcdd..",".....deeccdddeeeeddccbbccddc....","....deeddcdddeeedccbyyybccb.....","....eedd88jddedc1000yy100bb.....","...dedcc7jideeccyp0yyyyp0bb.....","...deccbbicdddbxy10yyyy10b......","...dcccbbncjdcbyyyyyyxyyxb......","..bdcccbabckcbxyyyyxxyyyy.......","..bcdccbcbciconxxyyyyyyyx.......","...cdcc..12...B67BCBBxxn........","...bccb.....pqqvqvvqppB.........","....cbc....67opqqqqpoCD6........","....ccb...778BDoppopDDC76.......","....bcb..7787BDCpopBCCB676......","....bcb..7876CDDojBDCCB577......","....bb..6776BCDDCBBDCCB5677.....","...bba..6775BCCCDijCCCB.676.....",".......6776.BCCCCBBCCCB.567.....",".......5ki5.BDCCCijCDCB.iki.....",".......BCCB2BCCCBBBBCBB2BCB.....",".......BCCBBCBAAAjkjABBABCB.....",".......BCCBBBAABBBABBAAABCB.....",".......BBBAACA32333322BABBA.....",".......ABA2BA2333333322AAB......","..........244432....13333.......","..........233332....12233.......","...........22221....11222.......","..........1C67CB....1BC76B......","..........1AABA1....1ABAA1......","..........1BBCC1....1BBBB1......","..........1BCji1....1BBij1......","..........1BBCA1....1BBBB1......","..........1CBBCB....1BCBBBA.....",".........1BCDCBBB...1BCCCDDBB...",".........1AAAAAA1...1AAAAAAA1...","................................","................................"],"p":{"0":"160f26","1":"282139","2":"40354c","3":"5c5167","4":"81748a","5":"ada6ac","6":"e6dccb","7":"fff2d8","8":"fffff1","i":"de9951","j":"ffd664","k":"fff69b","r":"852946","s":"c64150","t":"ed6354","u":"ff9371","o":"1d4c59","p":"247877","q":"3cb3a1","v":"84efd0","w":"d4ffdf","a":"191b34","b":"242747","c":"394977","d":"5279bd","e":"68ace8","f":"98e0fc","g":"defdff","A":"493c55","B":"6c5d73","C":"908491","D":"b8acaf","E":"ded6cb","F":"fff1d5","G":"fffff3","h":"994958","n":"d6745a","x":"f39a65","y":"ffc486","z":"ffdb9d"},"n":"Nehir","b":0,"id":7},{"grid":["................................",".............DDDD...............","............DEEEDeee............","..........DDCDDDDDDDfe..........","........DEEEFFFFEEEEDCee........","......DEEEFFFEEEEEEEDDCfe.......",".....DEEFFFEEEEEEEEEEDDCf.......","....DEEEEEEEDDEEEEEEEEDDCe......","....CDDDDCCDCCCDCCDCCDDDDfe.....","...CDCCDCCDDDEEDDDDDDCDDDCee....","...CDDEDEEDDEDEDEDEDDDEDDCee....","...CDDDDDDDDDDDDDDDD6776DCee....","...BBBBB1111BBBBBBBB6BB6BCed....","....dedd14421eycddeedcyycddd....","...deedc17i21dx1000dcc100cdd....","....ddcc14421dyyr0yyyyyr0bcd....","......cc11111cyy10yyyyy10b.c....",".......bc111nxxyyyyyyxyyx.......","......ccbbk111xyyyyyyyyyy.......",".....bbbbcib.11111yyyyyyx.......",".......11..33332nnxxxxxn........","..........456654hnnx4432........",".........CD5667776776641........","........CDED5355554453CD........",".......CDEDDB24576641CCD........",".......DEDDCB24k76411CDCD.......","......DEDDCBB24576611DCCDD......","......DDDCCBB245765j1CDCCD......","......CjjDCB123j76541CCBCD......","......CCCCB1C23465541CCBBB......","......BBCCB1C13555541CBAA1......",".......11120B12222221B3AAA......",".......77563BB111ij11A3655......",".......25523AB223322213322......","........1133A322322221311.......","........23222211...122222.......","........2231332....1222332......","........2333332....1233332......",".........23332.....123332.......",".........12222......12222.......",".........1CCC1......1CCC1.......",".........17776......16776.......","........1123211....1122321......","........1EED2677...1DEC22677....",".......1DCC566666..BCC5556666...",".......1666666661..1666666661...","................................","................................"],"p":{"0":"160f26","1":"282139","2":"40354c","3":"5c5167","4":"81748a","5":"ada6ac","6":"e6dccb","7":"fff2d8","8":"fffff1","i":"de9951","j":"ffd664","k":"fff69b","r":"852946","s":"c64150","t":"ed6354","u":"ff9371","o":"1d4c59","p":"247877","q":"3cb3a1","v":"84efd0","w":"d4ffdf","a":"16142a","b":"272239","c":"393250","d":"51476c","e":"695981","f":"9689bb","g":"c3c3ec","A":"432641","B":"7b3b46","C":"ab573b","D":"d88537","E":"ffc354","F":"ffe28a","G":"fff7c2","h":"813540","n":"ae4b40","x":"d87046","y":"f39d5d","z":"ffc778"},"n":"Atlas","b":1,"id":8},{"grid":["................................","................................","...............eeeeee...........","...e...ee...eefffffffee.........","..eee.eee.eeffeeffffffffff......","...dedeedeeefeeefggfffeeffe.....","...ddcccbbeeeeeeefeffeeefffe....","..bbbbbbbbbeeffeeeeeeeeeefeee...","..ccdcccdcbefefeeeefffeeeeedee..",".bcdeeeeddcbeeeeeeffeeedeeedde..",".bceffejjkkjjeeeeffeeddddedddd..","..bceedssssrreeeffeedddccddcdd..","...cdddcrssrdeeeeddccbbccddc....","...bcddcccdddeeedccbyyybccb.....","....bccbincddedc1000yy100bb.....","....bddinycdeeccyp0yyyyp0bb.....","...bcddbnxcdddbxy10yyyy10b......","...bcdddbncjdcbyyyyyyxyyxb......","..bcdedcabckcbxyyyyxxyyyy.......","..bcedcccbciconxxyyyyyyyx.......",".......11..33332nnxxxxxn........","..........45sssssssssss2........",".........CD5rststttsssr1........","........CDED5rrrssssrrCD........",".......CDEDDBsr576641CCD........",".......DEDDCB24k76411CDCD.......","......DEDDCBB24576611DCCDD......","......DDDCCBB245765j1CDCCD......","......CjjDCB123j76541CCBCD......","......CCCCB1C23465541CCBBB......","......BBCCB1C13555541CBAA1......",".......11120B12222221B3AAA......",".......77563BB111ij11A3655......",".......25523AB223322213322......","........1133A322322221311.......","........23222211...122222.......","........2231332....1222332......","........2333332....1233332......",".........23332.....123332.......",".........12222......12222.......",".........1CCC1......1CCC1.......",".........17776......16776.......","........1123211....1122321......","........1EED2677...1DEC22677....",".......1DCC566666..BCC5556666...",".......1666666661..1666666661...","................................","................................"],"p":{"0":"160f26","1":"282139","2":"40354c","3":"5c5167","4":"81748a","5":"ada6ac","6":"e6dccb","7":"fff2d8","8":"fffff1","i":"de9951","j":"ffd664","k":"fff69b","r":"852946","s":"c64150","t":"ed6354","u":"ff9371","o":"1d4c59","p":"247877","q":"3cb3a1","v":"84efd0","w":"d4ffdf","a":"311f3d","b":"592947","c":"8e3d5b","d":"c65668","e":"ef7980","f":"ffaaa0","g":"ffd7ae","A":"16142a","B":"272239","C":"393250","D":"51476c","E":"695981","F":"9689bb","G":"c3c3ec","h":"994958","n":"d6745a","x":"f39a65","y":"ffc486","z":"ffdb9d"},"n":"Mira","b":1,"id":9},{"grid":["................................","................................","...........c..cc.......c........","........cccbdcddcc...bcb........","........bbcccccddddcccbbc.......","......cbcdddddcccccddcdccb......",".......dddddcccccccccccdccc.....",".....cddccdccbbccdeeddccccc.....","....cccccbccbbbcd67feccccccb....","....ccbcbbabbbeed76edbcccbcb....","...bbbaaccccbddd65dcbcccbbbcbb..","..bbAABBBAbbbccc5ccbbccbbbbbb...","...ACDDDCAbbbc5dbbbbccbaabbbb...","...ADEFGDAbbbcdbaabccbbbababb...","...ADE7GDAabbcb1000yyy100aaab...","..bADEGEDAyabbbys0yyyyys0a..b...","...ACDDDCAnxabay10yyyyy10a......","...bABBBAn5xnaxyyyyyyxyyx.......",".....abbaa7hhnxyyyyhnyyyy.......","....abbaaa...qvvvpyyyyyyx.......","..........33qqpppnxxxxxnB.......",".........o2qvvqqhnnxppBBA.......","........opqqpqvvvvqqqqqoBB......","........pqppppqqqqjkppoCBB......","........ppoBBCCCABioioBCBA......",".........oDCCABBBABiBBBABBA.....",".........2DCCABCCABqBBBABCB.....",".........2CBAABBBCCBBBB.qpo.....",".........3qpoABCCBBBBBB.BCB.....",".........3CBAqqqqqppooBBBBA.....",".....o...3BAAppppppopoBBBBA.....",".....o...3ABAooiikooooBBBB......",".........AAA.CCBBACCBBABBA......",".......AAABBBBCBBAACBBBBCA......","........CCBAABCCA..ABBABBB......","........BBAA1BCCB..ABCBAAB......","........BBA..BBBB..ABBBAAB......",".......BBA...ABBA..ABBA..BB.....",".......BA...AABBA..ABBA...B.....",".......A...BjqiAA.AiqjBB........","...........ABBBAA.ABBBBB........","...........ABBBAA.ABBBBB........","............AABCBA.AABBCB.......","............ACBBCB.ABBBCCC......","...........BBBCDDC.ABBBCDCCB....","...........AAAAAAA.AAAAAAAAA....","................................","................................"],"p":{"0":"160f26","1":"282139","2":"40354c","3":"5c5167","4":"81748a","5":"ada6ac","6":"e6dccb","7":"fff2d8","8":"fffff1","i":"de9951","j":"ffd664","k":"fff69b","r":"852946","s":"c64150","t":"ed6354","u":"ff9371","o":"1d4c59","p":"247877","q":"3cb3a1","v":"84efd0","w":"d4ffdf","a":"493c55","b":"6c5d73","c":"908491","d":"b8acaf","e":"ded6cb","f":"fff1d5","g":"fffff3","A":"191b34","B":"242747","C":"394977","D":"5279bd","E":"68ace8","F":"98e0fc","G":"defdff","h":"873b49","n":"bb5746","x":"e37c52","y":"ffad6f","z":"ffd28a"},"n":"Bora","b":2,"id":10},{"grid":["................................",".............i..................","...........qjiipeeee............","...........eppoffffffe..........",".........eBCCCCBCCffffee........",".......BCCDDEDDEDDCBffffe.......",".....BCCDEEDDEEEEEDCBffff.......","....BCDDEEDDEEEEDDDDCBfffe......","...BCDDDDDCCCCCBBBAAABfgffe.....","...BCCCBBAAAAAeeeefeffffffee....","...eA78j7eeffeeeeefffeeeefee....","....dekjdeeeeedeeeeffedeeeee....",".....ji7cddeeecddeeeedcdeeed....","....deddcchcdeycddeedcyycddd....","...deedccnxncdx1000dcc100cdd....","....ddccdyyxndyyr0yyyyyr0bcd....","......ccnxnxncyy10yyyyy10b.c....",".......bcnjxnxxyyyyyyxyyx.......","......ccbbkhhnxyyyyyyyyyy.......",".....bbbbcib..nxxyyyyyyyx.......","........121.6777nnxxxxxn........","...........778777xxy7666........","..........D67766Bqvj777DD.......",".........DE566BBBonj77ADE.......","........DEEDCCCCCjiABACCDD......","........DEEDCDBBC5ABADBCDE......","........FEECCDBBCABACDBCDE......","........EEFBCDCCABACCDB.CD......","........EEDBCDCAkABCCDB.BC......","........DCCBBDABA5BCCDB.BB......","........766BAABABAAABBB266......","........AABDDDBA6AAAA6C3AB......","........AADDEFDA66666664AB......","........AABBiBBA33332223AA......",".........ACDCDCA1..123332.......",".........2AAAAA2....23332.......",".........234332.....12332.......",".........233322.....12222.......",".........122221.....11221.......",".........AFEFCA.....ACEEC.......",".........ABBBA1.....ABCCC.......",".........ABBBCA.....ABBBB.......",".........AjkiAA.....ACjjBA......",".........ACBCAB.....ABABBCB.....","........ACDCCCCA....ABBCDDCC....","........AAAAAAA1....AAAAAAA1....","................................","................................"],"p":{"0":"160f26","1":"282139","2":"40354c","3":"5c5167","4":"81748a","5":"ada6ac","6":"e6dccb","7":"fff2d8","8":"fffff1","i":"de9951","j":"ffd664","k":"fff69b","r":"852946","s":"c64150","t":"ed6354","u":"ff9371","o":"1d4c59","p":"247877","q":"3cb3a1","v":"84efd0","w":"d4ffdf","a":"152537","b":"214251","c":"24636b","d":"328677","e":"52b383","f":"93dd96","g":"e6ffc9","A":"432641","B":"7b3b46","C":"ab573b","D":"d88537","E":"ffc354","F":"ffe28a","G":"fff7c2","h":"994455","n":"c46555","x":"ef956d","y":"ffc292","z":"ffe3af"},"n":"Sera","b":3,"id":11},{"grid":["................................",".......6..................6.....","......55.......eeeeee....55.....","......556...eefffffffee.655.....","......4456eeffeefffffff6544.....","......33445efeeefggfff54433.....",".......23334eeeeefeff43332fe....","........2233effeeeeee3322feee...",".......ddeeefefeeeefffeeeeedee..",".......ddeeeeeeeeeffeeedeeedde..",".......dddedeeeeeffeeddddedddd..",".......dddeddeeeffeedddccddcdd..","......bcccdddeeeeddccbbccddc....",".....bcjicdddeeedccbyyybccb.....","....bcckincddedc1000yy100bb.....","....bddinycdeeccys0yyyys0bb.....","...bcddbnxcdddbxy10yyyy10b......","...bcdddbncjdc012231113321......","..bcdedcabckc011222332211.......","..bcedcccbcic00111112221x.......","..bddccbb.33ttt00011101nB.......","..bedccb.r2tuutthnnxssBBA.......","..cedccbrsttstuuuutttttrBB......","..cedccbstssssttttjkssrCBB......","..cddccbssrBBCCCABirirBCBA......","..ccddccbrDCCABBBABiBBBABBA.....","...bccdccbDCCABCCABtBBBABCB.....","...bcccdcbCBAABBBCCBBBB.tsr.....","....bbcdcctsrABCCBBBBBB.BCB.....",".....bccdcCBAtttttssrrBBBBA.....",".....rbcccBAAssssssrsrBBBBA.....",".....rbcccABArriikrrrrBBBB......",".....bccbAAA.CCBBACCBBABBA......",".....22AAABBBBCBBAACBBBBCA......","........CCBAABCCA..ABBABBB......","........BBAA1BCCB..ABCBAAB......","........BBA..BBBB..ABBBAAB......",".......BBA...ABBA..ABBA..BB.....",".......BA...AABBA..ABBA...B.....",".......A...BjtiAA.AitjBB........","...........ABBBAA.ABBBBB........","...........ABBBAA.ABBBBB........","............AABCBA.AABBCB.......","............ACBBCB.ABBBCCC......","...........BBBCDDC.ABBBCDCCB....","...........AAAAAAA.AAAAAAAAA....","................................","................................"],"p":{"0":"160f26","1":"282139","2":"40354c","3":"5c5167","4":"81748a","5":"ada6ac","6":"e6dccb","7":"fff2d8","8":"fffff1","i":"de9951","j":"ffd664","k":"fff69b","r":"852946","s":"c64150","t":"ed6354","u":"ff9371","o":"1d4c59","p":"247877","q":"3cb3a1","v":"84efd0","w":"d4ffdf","a":"16142a","b":"272239","c":"393250","d":"51476c","e":"695981","f":"9689bb","g":"c3c3ec","A":"16142a","B":"272239","C":"393250","D":"51476c","E":"695981","F":"9689bb","G":"c3c3ec","h":"873b49","n":"bb5746","x":"e37c52","y":"ffad6f","z":"ffd28a"},"n":"Gölge","b":2,"id":12},{"grid":["................................","................................","...........c..cc.......c........","........cccbdcddcc...bcb........","........bbcccccddddcccbbc.......","......cbcdddddcccccddcdccb......",".......dddddcccccccccccdccc.....",".....cddcccccbbccdeeddccccc.....","....cccccbbbbbbcd67feccccccb....","....ccbbbbbbbbbd676edbcccbcb....","...bbbbcccccbbde65dcbcccbbbcbb..","..bbssssrrssbbd65ccbbccbbbbbb...","...rttssssrrbc5dbbbbccbaabbbb...","...rssrrsrsbbcdbaabccbbbababb...","...rrbcbarabbcb1000yyy100aaab...","..bsrcbbnyyabbbys0yyyyys0a..b...","...rsbabnxnxabay10yyyyy10a......","...rrbaaan5xnaxyyyyyyxyyx.......","....srbbaa7hhnxyyyyhnyyyy.......","....rtsaaa....nxxyyyyyyyx.......",".....ssr1..333377nxxxxxn........","......rrsr45676666666672........",".......rsrr5666777666641........","........CDED5355554453CD........",".......CDEDDB24576641CCD........",".......DEDDCB24k76411CDCD.......","......DEDDCBB24576611DCCDD......","......DDDCCBB245765j1CDCCD......","......CjjDCB123j76541CCBCD......","......CCCCB1C23465541CCBBB......","......BBCCB1C13555541CBAA1......",".......11120B12222221B3AAA......",".......77563BB111ij11A3655......",".......25523AB223322213322......","........1133A322322221311.......","........23222211...122222.......","........2231332....1222332......","........2333332....1233332......",".........23332.....123332.......",".........12222......12222.......",".........1CCC1......1CCC1.......",".........17776......16776.......","........1123211....1122321......","........1EED2677...1DEC22677....",".......1DCC566666..BCC5556666...",".......1666666661..1666666661...","................................","................................"],"p":{"0":"160f26","1":"282139","2":"40354c","3":"5c5167","4":"81748a","5":"ada6ac","6":"e6dccb","7":"fff2d8","8":"fffff1","i":"de9951","j":"ffd664","k":"fff69b","r":"852946","s":"c64150","t":"ed6354","u":"ff9371","o":"1d4c59","p":"247877","q":"3cb3a1","v":"84efd0","w":"d4ffdf","a":"432641","b":"7b3b46","c":"ab573b","d":"d88537","e":"ffc354","f":"ffe28a","g":"fff7c2","A":"152537","B":"214251","C":"24636b","D":"328677","E":"52b383","F":"93dd96","G":"e6ffc9","h":"813540","n":"ae4b40","x":"d87046","y":"f39d5d","z":"ffc778"},"n":"Ateş","b":1,"id":13},{"grid":["................................","..................i..i..i.......","............dc.d..jijjjij.......","..........ddeeccddikkkkki.......","........ccddeeeeeeijrijii.......","........ccddeefeedccccdddc......",".....ccdddeeefeffffeeddddc......",".....cccdeeedddddeeeedddcc......","....ccddedddcdddddcddeedccb.....","....ccdddddcccddeedcdddddcc.....","...ccddcccdccceddedccddddcc.....","....7ij7cbbccdddddcbccccccb.....","....j77ibbacdcdcccbbaacccbb.....","...b7ij7ababcccbbaccdcabcbb.....","...cccjcbnabbbc1000yxy100ab.....",".....bicnyyxabyyr0yyyyyr0ab.....","......icnxnxnbyy10yyyyy10aa.....",".....bicbnxxixxyyyyyyxyyxa......","....bbibbcnhjnxyyyhhxyyyy.......","......ibbbaa.rnxxyyyyyyyx.......","......j..12...B67BCBBxxn........","......i......DC667sj67B.........","...........67EDC66r6BCD6........","..........778BDCCCjDDDC76.......",".........7787BDC7BDBCCB676......",".........7876CDDC6BDCCB577......","........6776BCDDCBBDCCB5677.....","........6775BCCCDijCCCB.676.....",".......6776.BCCCCBBCCCB.567.....",".......5ki5.BDCCCijCDCB.iki.....",".......BCCB2BCCCBBBBCBB2BCB.....",".......BCCBBCBAAAjkjABBABCB.....",".......BCCBBBAABBBABBAAABCB.....",".......BBBAACA32333322BABBA.....",".......ABA2BA2333333322AAB......","..........244432....13333.......","..........233332....12233.......","...........22221....11222.......","..........1C67CB....1BC76B......","..........1AABA1....1ABAA1......","..........1BBCC1....1BBBB1......","..........1BCji1....1BBij1......","..........1BBCA1....1BBBB1......","..........1CBBCB....1BCBBBA.....",".........1BCDCBBB...1BCCCDDBB...",".........1AAAAAA1...1AAAAAAA1...","................................","................................"],"p":{"0":"160f26","1":"282139","2":"40354c","3":"5c5167","4":"81748a","5":"ada6ac","6":"e6dccb","7":"fff2d8","8":"fffff1","i":"de9951","j":"ffd664","k":"fff69b","r":"852946","s":"c64150","t":"ed6354","u":"ff9371","o":"1d4c59","p":"247877","q":"3cb3a1","v":"84efd0","w":"d4ffdf","a":"311f3d","b":"592947","c":"8e3d5b","d":"c65668","e":"ef7980","f":"ffaaa0","g":"ffd7ae","A":"311e47","B":"543569","C":"82509c","D":"a874ce","E":"cda3f6","F":"f3d7ff","G":"fff1ff","h":"873b49","n":"bb5746","x":"e37c52","y":"ffad6f","z":"ffd28a"},"n":"İdil","b":0,"id":14},{"grid":["................................","......c.................c.......",".....cdc......eeeeee...cdc......",".....cedc..eeffffffffecdec......",".....ce6dceffffffffffcd6ec......",".....ce6ndcfffffffffcdn6ec......",".....ceddcdfffffffffdcdddc......",".....ddccdfffffffffefdccdd......","......effffggffeeeeffffgffe.....","....eeffggfffeeeeefeffffffee....","...eefffeeeffeeeeefffeeeefee....","....deeddeeeeedeeeeffedeeeee....",".....edccddeeecddeeeedcdeeed....","....deddcchcdeycddeedcyycddd....","...deedccnxncdx1000dcc100cdd....","....ddccdyyxndyyr0yyyyyr0bcd....","......ccnxnxncyy10yyyyy10b.c....",".......bcnjxnxxyyyyyyxyyx.......","......ccbbkhhnxyyyyyyyyyy.......",".....bbbbcib..nxxyyyyyyyx.......",".......11..3333DDEEExxxn........","..........4566DFGEEEDDDCC.......",".........CD566CCDEEEEDDC........","........CDED53CCDBBBCCCD........",".......CDEDDB24CD6641CCD........",".......DEDDCB24k76411CDCD.......","......DEDDCBB24576611DCCDD......","......DDDCCBB245765j1CDCCD......","......CjjDCB123j76541CCBCD......","......CCCCB1C23465541CCBBB......","......BBCCB1C13555541CBAA1......",".......11120B12222221B3AAA......",".......77563BB111ij11A3655......",".......25523AB223322213322......","........1133A322322221311.......","........23222211...122222.......","........2231332....1222332......","........2333332....1233332......",".........23332.....123332.......",".........12222......12222.......",".........1CCC1......1CCC1.......",".........17776......16776.......","........1123211....1122321......","........1EED2677...1DEC22677....",".......1DCC566666..BCC5556666...",".......1666666661..1666666661...","................................","................................"],"p":{"0":"160f26","1":"282139","2":"40354c","3":"5c5167","4":"81748a","5":"ada6ac","6":"e6dccb","7":"fff2d8","8":"fffff1","i":"de9951","j":"ffd664","k":"fff69b","r":"852946","s":"c64150","t":"ed6354","u":"ff9371","o":"1d4c59","p":"247877","q":"3cb3a1","v":"84efd0","w":"d4ffdf","a":"432641","b":"7b3b46","c":"ab573b","d":"d88537","e":"ffc354","f":"ffe28a","g":"fff7c2","A":"16142a","B":"272239","C":"393250","D":"51476c","E":"695981","F":"9689bb","G":"c3c3ec","h":"994455","n":"c46555","x":"ef956d","y":"ffc292","z":"ffe3af"},"n":"Pars","b":1,"id":15}];
const groups={
'Günlük':['Bekle','Etrafa bak','Esne','Otur','Uyu','Rüya gör','Uyan','Geril','Hapşır','Üşü','Düşün','Dinle'],
'Duygular':['Kork','Panikle','Kalp gönder','Utan','Kahkaha at','Ağla','Küs','Öfkelen','Şaşır','Sevin','Göz kırp','Âşık ol'],
'Hareket':['Yürü','Koş','Tökezle','Düş','Kay','Yuvarlan','Zıpla','Takla at','Kaçın','İncele','Dans et','Zafer'],
'Sohbet':['El salla','Selam ver','Konuş','Onayla','Reddet','Alkışla','Çağır','Öpücük','Sarıl','Çak yap','Yazı yaz','Vedalaş'],
'Özel':['Kar küresi','Hava gitarı','Kelebek','Kâğıt uçak','Ateş topu','Sihir','Top sektir','Yağmur','Ritim tut','Baloncuk','Telsiz','Çiçek','Işınlan','Boks','Yıldız tut','Pati ver']
}
const actions=Object.values(groups).flat()
const durations=[4,3,3.6,4.4,9,7,3,3.1,2.5,3,4,3, 2.6,3,3.6,3.2,3,3.5,3,3.3,2.6,3,2.5,3.6, 3.6,2.8,3.3,4.2,3.2,2.7,2.3,2.6,2.5,3.6,4.3,2.8, 3,2.6,3,2.5,2.5,3,3,3.1,3.7,3,4,3.3]
const {sin,cos,abs,round:R,max,min,PI}=Math,TAU=2*PI,cl=x=>min(1,max(0,x)),ease=x=>(x=cl(x),x*x*(3-2*x)),lerp=(a,b,t)=>a+(b-a)*t
function pose(id,m,t,duo=false){
 const dur=durations[m]||4,s=t*dur,a=t*TAU,phase=id*1.86+s*(2+id%4*.3),wave=sin(phase),f=(a,b)=>ease((t-a)/(b-a)),win=(a,b,c,d)=>f(a,b)-f(c,d),u=win(0,.19,.81,1),k=win(.07,.3,.67,.94),jump=(a,b)=>{let v=cl((t-a)/(b-a));return 4*v*(1-v)}
 let p={id,m,t,s,x:0,y:0,sit:0,lie:0,lean:0,nod:0,tilt:0,bob:wave*.58,rot:0,eye:(s+.527*id)%2.72<.115?'shut':'',lip:'',fx:[],look:0,legs:[[-4,0],[5,0]],hands:[[-8,-12],[9,-12]],swing:0,blush:0,opacity:1}
 let {hands:h,legs:l,fx}=p
 const both=(x,y,v=u)=>{hand(0,-x,y,v);hand(1,x,y,v)},hand=(i,x,y,v=u)=>h[i]=[lerp(h[i][0],x,v),lerp(h[i][1],y,v)],face=(eye,lip,v=u)=>{if(v>.42){p.eye=eye;p.lip=lip}},step=(rate,amp,b)=>{let q=s*rate;p.bob-=abs(sin(q))*2*b;p.lean=.14*b;for(let i=0;i<2;i++){let g=q+PI*i;l[i][0]+=cos(g)*amp*b;l[i][1]-=max(0,sin(g))*amp*.8*b;hand(i,(i?5:-5)-cos(g)*amp,-13-abs(cos(g))*amp*.55,b)}}
 const say=(name,x=12,y=-48,v=u)=>{if(v>.45)fx.push([name,x,y])}, flutter=sin(a*5),j=sin(a*3),shake=sin(a*13),bounce=abs(j),active=t>.16&&t<.84
 const heart=(i=0,delay=.3)=>{let z=(t-delay)*2;if(z>=0&&z<1)fx.push(['heart',10+15*z+sin(8*z+i)*3,-22-34*z,cl(min(z*8,5-5*z))])}
 switch(m){
 case 0:p.look=win(.3,.37,.55,.63)*-1;p.nod=wave*.025;break
 case 1:p.look=2*(win(.05,.14,.4,.45)-win(.45,.54,.82,.93));p.nod=-.09*u;p.lean=-p.look*.075;hand(0,2,-32,k);break
 case 2:p.nod=-.19*k+.25*win(.67,.79,.81,1);face('shut','o',k);hand(0,2,-26,k);hand(1,12,-34,k);p.y=sin(a)*k;break
 case 3:p.sit=u;p.lean=-.13*u;p.nod=.14*k;p.look=-k;break
 case 4:case 5:case 6:{
 const sleep=m===6?1-f(.24,.66):win(.15,.29,.8,.94),sitting=m===6?1-f(.56,.83):win(.07,.16,.9,1)
 p.sit=sitting;p.lie=sleep;p.bob=(1+sin(s*3))*sleep;p.nod=.21*sitting;face('shut','',sitting);p.lean=sitting*.2
 if(sleep>.85){say('z',8,-24,1);if(m===5){say('dream',-9,-38,1);p.swing=sin(s*6)*3;face('glad','smile',1)}}
 if(m===6){both(12,-35,win(.54,.77,.82,1));p.nod-=.45*k;face('shut','o',win(.47,.68,.8,.95))}
 break}
 case 7:both(14,-34,k);p.lean=.27*j*k;p.nod=-.31*k;face('shut','smile',k);break
 case 8:{let q=win(.29,.365,.41,.6)+win(.59,.65,.7,.91);p.lean=-.25*u+.86*q;p.nod=-.2*u+.5*q;both(3,-26,u);face('shut','o');if(q>.7)say('puff',23,-21);break}
 case 9:both(1,-19);p.x=shake*u;p.sit=.2*u;face('sad','w');say('ice');break
 case 10:hand(0,2,-24);hand(1,-3,-17);p.nod=-k*.18;p.look=-k;say('question');break
 case 11:p.lean=.25*u;p.nod=-.19*u;hand(0,-6,-29);say('sound',-14,-35);break
 case 12:case 13:{
 let q=win(.08,.14,.68,.96);if(m===13)step(27,5,q)
 p.x=-9*q+shake*1.6*q;p.y=-jump(.08,.36)*11;p.lean=-.26*q;p.nod=-.09*q;p.sit=.15*win(.34,.4,.68,.95)
 both(m===12?6:15,m===12?-26:-29+shake*6,q);face('shock','o',q);say('bang',13,-49,q);if(m===13)say('sweat',-14,-40,q);break}
 case 14:case 47:case 43:
 p.lean=.16*k;hand(0,4,-24,u);hand(1,7+7*k,-22,u);face('glad','smile');p.blush=u;heart();if(m===14){heart(2,.41);heart(4,.49)}if(m===43)face('shut','kiss');if(m===47){hand(0,-10+4*flutter,-34,u);p.y=-5*jump(.12,.42)}break
 case 15:both(4,-27,u);p.lean=.13*k;p.nod=.22*k;face('shut','');p.blush=u;p.x=flutter*k*.8;break
 case 16:both(2,-17);p.nod=-.24*u+.15*j*u;p.lean=.18*flutter*u;p.y=-2*bounce*u;face('glad','laugh');say('laugh');break
 case 17:hand(0,0,-29+flutter*2);p.nod=.25*u;face('sad','w');say('tear',6,-28);break
 case 18:both(-3,-19);p.lean=-.15*u;p.nod=-.16*u;p.look=-u;face('grump','w');break
 case 19:p.x=shake*u;p.lean=.12*u;both(11,-17+2*flutter);l[1][1]=-4*max(0,j)*u;face('grump','w');say('mad');break
 case 20:p.lean=-.1*k;both(13,-14);p.nod=-.12*k;face('shock','o');say('question');break
 case 21:case 35:p.y=-u*(m===21?abs(j)*9:jump(.23,.63)*9);both(12,-35);if(m===35)hand(0,-7,-18);face('glad','smile');say('confetti',0,-45);break
 case 22:p.nod=-.22*k;face('wink','smile',k);hand(0,-6,-29,k);say('shine',14,-36,k);break
 case 23:both(3,-22);p.blush=u;face('love','smile');p.y=-bounce*u*2;heart(1,.13);heart(2,.34);heart(3,.49);break
 case 24:case 25:step(m===24?8:15,m===24?6:8,u);p.x=(duo?5:16)*sin(a)*u;if(m===25){p.lean=.35*u;say('dust',-11,-3)}break
 case 26:case 27:case 28:{
 let q=win(.19,.4,.64,.93),recover=win(.55,.74,.86,.96),v=win(.13,.19,.34,.52)
 step(14,6,win(0,.08,.16,.25));p.x=10*q+6*v;p.y=-jump(.17,.36)*4;p.lean=(m===28?-.6:.68)*v*(m===27?1-f(.28,.39):1);p.sit= m===26?.5*q:q;p.nod=.29*q;p.lie=m===27?win(.27,.4,.55,.74):0
 both(16,-23+flutter*5,v);face('shock','o',v);face('shut','w',q);if(recover>.55){p.eye='';p.look=sin(23*s);p.blush=1}
 if(t>.34&&t<.55)say('dust',7,-2,1);if(q>.8)say('dizzy',0,m===27?-32:-39,1);break}
 case 29:case 31:{let v=f(.2,.73);p.rot=TAU*v;p.sit=win(.04,.22,.69,.94)*(m===29?.99:.57);p.y=-(m===29?4:14)*jump(.16,.79);p.x=-10*sin(a)*u;both(3,-18);face('shut','');break}
 case 30:p.y=-jump(.18,.77)*18;p.sit=.4*(win(.02,.14,.14,.24)+win(.73,.8,.8,.96));both(14,-32,k);l[0][1]=-6*k;face('glad','smile',k);break
 case 32:p.lean=-.54*k;p.sit=.48*k;p.x=-9*k;both(12,-18);face('grump','');break
 case 33:p.sit=.52*k;p.nod=.4*k;p.lean=.38*k;hand(1,14,-12,k);say('question',17,-38);break
 case 34:p.lean=.29*j*u;p.nod=-.22*j*u;p.y=-bounce*3*u;for(let i=0;i<2;i++){let d=i?1:-1;hand(i,d*13,-23+d*flutter*11);l[i][1]-=max(0,d*j)*6*u}face('glad','smile');say('note');break
 case 36:hand(0,-10+flutter*4,-33);face('glad','smile');p.lean=.08*j*u;break
 case 37:hand(0,-4,-33);p.lean=.2*k;face('shut','');break
 case 38:hand(1,12,-21+flutter*3);p.nod=.1*j*u;face('',flutter>0?'o':'smile');say('talk',16,-45);break
 case 39:p.nod=.37*j*u;p.lean=.08*j*u;face('shut','smile',k);break
 case 40:p.look=j*u;p.x=2*j*u;p.nod=.13*j*u;face('grump','');break
 case 41:both(1+abs(flutter)*6,-21);face('glad','smile');p.bob+=bounce*u;if(abs(flutter)<.35)say('shine',3,-22);break
 case 42:hand(1,15-abs(j)*8,-24-bounce*5);p.lean=.15*u;face('','smile');break
 case 44:case 45:p.x=(duo?(m===44?18:12):5)*k;hand(0,m===44?12:16,m===44?-18:-29,k);hand(1,14,-23,k);p.lean=.14*k;face('glad','smile');if(m===44)heart(0,.23);else say('shine',17,-30,k);break
 case 46:both(3,-19+shake);p.nod=.25*u;say('phone',4,-20);say('talk',13,-45,k);break
 case 48:both(2,-20);say('snow',5,-24);p.nod=.2*u;break
 case 49:hand(0,2,-17+j*3);hand(1,15,-23);p.nod=flutter*.32*u;p.lean=.15*j*u;say('guitar',2,-17);say('note');face('shut','smile');break
 case 50:hand(1,14,-21);p.nod=-.19*j*u;say('butterfly',16,-24);break
 case 51:hand(0,13*k,-23);p.lean=(k-.66)*u; if(t>.13&&t<.85)fx.push(['plane',4+f(.39,.86)*38,-24-f(.39,.86)*22]);break
 case 52:both(7,-20);face('grump','');say('fire',9,-24);p.x=shake*k;break
 case 53:both(16,-24);p.y=-k*(6+j*2);say('magic',0,-24);face('shut','smile');break
 case 54:hand(1,15,-15+j*4);p.lean=.15*u;say('ball',16,-4-14*abs(j));break
 case 55:hand(0,6,-19);say('rain',8,-19);break
 case 56:both(9,-29);p.nod=.24*flutter*u;p.lean=.21*j*u;face('shut','smile');say('note');break
 case 57:hand(0,8,-25);face('shut','kiss');say('bubble',11,-27);break
 case 58:hand(0,-6,-26);face('',flutter>0?'o':'');say('sound',-14,-29);say('radio',-5,-26);break
 case 59:p.sit=.45*k;hand(1,14,-12);p.nod=.22*u;say('flower',16,-1);face('glad','smile',k);break
 case 60:p.opacity=1-win(.14,.36,.52,.78);p.x=14*k;say('magic',0,-20);break
 case 61:for(let i=0;i<2;i++){let z=max(0,(i?1:-1)*flutter);hand(i,i*6+z*13,-23+z*2)}p.lean=.12*u+j*.1*u;face('grump','');break
 case 62:hand(1,14,-30);p.nod=-.24*u;say('star',14,-33-19*(1-k));break
 case 63:both(6,-22+2*flutter);p.nod=.15*j*u;face('glad','smile');say('paw',13,-42);break
 }
 return p
}
function canvas(w,h){let e=document.createElement('canvas');e.width=w;e.height=h;let c=e.getContext('2d');c.imageSmoothingEnabled=false;return c}
function box(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(R(x),R(y),R(w),R(h))}
function line(c,x,y,X,Y,col,size=1){let n=max(1,Math.ceil(max(abs(X-x),abs(Y-y))));for(let i=0;i<=n;i++)box(c,lerp(x,X,i/n)-(size-1)/2,lerp(y,Y,i/n)-(size-1)/2,size,size,col)}
const dark='#121027',pink='#ff7590',cream='#fff3db',gold='#ffce62',aqua='#80f2da'
function sparkle(c,x,y,k=2,col=gold){box(c,x-k,y,k*2+1,1,col);box(c,x,y-k,1,k*2+1,col);box(c,x,y,1,1,cream)}
function dot(c,x,y,r,color){r=R(r);for(let i=-r;i<=r;i++){let w=R(Math.sqrt(r*r-i*i));box(c,x-w,y+i,2*w+1,1,color)}}
function heartPic(c,x,y,col=pink){['.##..##.','########','########','.######.','..####..','...##...'].forEach((r,i)=>[...r].forEach((s,j)=>{if(s=='#')box(c,x+j-4,y+i-3,1,1,col)}));box(c,x-2,y-2,1,1,'#ffd8d8')}
const heads=canvas(32,22)
function src(c,d,x,y,w,h){
 for(let i=y;i<y+h;i++){let r=d.grid[i];for(let j=x;j<x+w;j++){let v=r[j];if(v!=='.')box(c,j,i,1,1,'#'+d.p[v])}}
}
function head(d,p){
 let c=heads;c.clearRect(0,0,32,22);src(c,d,0,0,32,20)
 let ink=dark,skin='#'+d.p.y
 if(p.eye||abs(p.look)>.51)for(let x of [16,22]){
 box(c,x-1,14,4,3,skin)
 switch(p.eye){
 case "shut":case "sad":box(c,x-1,16,3,1,ink);if(p.eye==='sad')box(c,x-1,15,1,1,ink);break
 case 'glad':line(c,x-1,16,x,15,ink);line(c,x+2,16,x+1,15,ink);break
 case 'shock':box(c,x-1,13,4,4,'#fff8ed');box(c,x,14,2,2,ink);break
 case 'love':box(c,x-1,14,1,1,'#db244b');box(c,x+1,14,1,1,'#db244b');box(c,x-1,15,3,1,'#db244b');box(c,x,16,1,1,'#db244b');break
 case 'grump':line(c,x-1,x===16?13:14,x+2,x===16?14:13,ink);box(c,x,15,2,2,ink);break
 case 'wink':if(x==16){box(c,x-1,15,4,1,ink);break}
 default:box(c,x-1,14,4,1,ink);box(c,x+min(1,max(-1,R(p.look))),15,2,2,ink)
 }}
 if(p.blush>.5){box(c,14,17,3,1,'#ea6b64');box(c,22,17,3,1,'#ea6b64')}
 if(p.lip){box(c,18,18,4,1,skin);let col='#762740';switch(p.lip){
 case 'o':box(c,19,17,2,3,col);break
 case 'laugh':box(c,18,17,4,2,col);box(c,19,19,2,1,pink);break
 case 'kiss':box(c,20,17,1,2,col);box(c,21,18,1,1,col);break
 case 'w':box(c,18,18,4,1,col);box(c,19,17,2,1,col);break
 default:box(c,18,18,3,1,col);box(c,21,17,1,1,col)}}
 return c.canvas
}
function effects(c,p,type,x,y,size=1){
 const {s,t}=p,w=sin(7*s),f=(speed,i=0)=>(s*speed+i)%1,rect=(a,b,w,h,k)=>box(c,x+a,y+b,w,h,k),ln=(a,b,u,v,k,bold)=>line(c,x+a,y+b,x+u,y+v,k,bold)
 switch(type){
 case 'heart':if(size>.5)heartPic(c,x,y);else sparkle(c,x,y,1,pink);break
 case 'z':for(let i=0;i<3;i++){let v=f(.45,i/3),a=v*7+sin(v*7)*3,b=-v*19,r=2+R(v*3);rect(a,b,r+1,1,cream);ln(a+r,b,a,b+r,cream);rect(a,b+r,r+1,1,cream)}break
 case 'dream':dot(c,x+7,y+9,1,cream);dot(c,x+5,y+6,2,cream);dot(c,x,y,6,cream);dot(c,x-5,y,4,cream);heartPic(c,x-1,y);break
 case 'shine':sparkle(c,x,y,2+R(w),gold);break
 case 'dust':case 'puff':case 'ice':case 'tear':case 'confetti':case 'sweat':case 'snow':case 'magic':{
 for(let i=0;i<10;i++){let v=f(.77+i*.03,i*.31),a=i*2.4+v*1.5
 if(type==='dust')dot(c,x-17*v,y-3*sin(v*PI),2*(1-v),'#d8acc1')
 if(type==='puff')dot(c,x+v*10,y+v*7+sin(a)*v*4,1,cream)
 if(type==='ice'||type==='snow')sparkle(c,x+cos(a)*(type==='ice'?11:6),y+v*12-6,i%2,'#befcff')
 if(type==='tear'&&i<3)rect(-6+i*3,v*12,1,3,aqua)
 if(type==='sweat'&&i<3)rect(-v*6,i*3-v*5,2,2,aqua)
 if(type==='confetti')rect(cos(i*5)*19,v*40-10,2,2,[pink,gold,aqua,cream][i%4])
 if(type==='magic')sparkle(c,x+cos(a)*21,y+sin(a)*21,i%3,i%2?'#eeacff':aqua)
 }break}
 case 'bang':rect(0,w,3,7,gold);rect(0,w+9,3,2,gold);break
 case 'question':rect(0,w,5,2,gold);rect(4,w+1,2,4,gold);rect(2,w+4,2,3,gold);rect(2,w+9,2,2,gold);break
 case 'sound':case 'laugh':for(let i=-1;i<=1;i++)ln(0,3*i,(type==='laugh'?1:-1)*(4+w),i*6,gold,2);break
 case 'mad':for(let i of [-1,1])for(let j of [-1,1]){ln(i,j,i*4,j,pink);ln(i,j,i,4*j,pink)}break
 case 'dizzy':for(let i=0;i<3;i++)sparkle(c,x+cos(s*6+i*2.1)*10,y+sin(s*6+i*2.1)*3,2,gold);break
 case 'note':rect(0,w,2,7,aqua);rect(1,w,4,2,aqua);rect(-3,6+w,5,3,aqua);break
 case 'talk':rect(-2,0,16,8,cream);rect(1,8,2,2,cream);for(let i=0;i<3;i++)rect(1+4*i,3+sin(s*9+i),2,2,dark);break
 case 'phone':case 'radio':rect(-3,-5,7,10,dark);rect(-2,-4,5,7,aqua);if(type==='radio')rect(-2,-10,1,8,dark);break
 case 'guitar':ln(0,0,17,-9,'#5a2926',4);ln(0,-1,17,-10,gold,2);dot(c,x-3,y,5,'#cb484c');dot(c,x+1,y-2,4,'#ed6959');dot(c,x,y,2,dark);break
 case 'butterfly':x+=4*sin(s*4);y+=5*sin(s*3)-6;for(let i of [-1,1]){dot(c,x+i*(2+w),y,2+w,pink);dot(c,x+i*2,y+3,1,gold)}rect(0,0,1,4,dark);break
 case 'plane':ln(-5,-2,6,0,cream,2);ln(6,0,-4,2,cream,2);ln(-3,0,-2,4,aqua);break
 case 'fire':for(let i=0;i<8;i++){let v=f(1.3,i*.33);dot(c,x+sin(i*4+v)*3,y-v*12,4*(1-v),'#ff5830')}dot(c,x,y-1,3,gold);dot(c,x,y,2,cream);break
 case 'ball':dot(c,x,y,4,dark);dot(c,x,y,3,'#f69849');ln(-3,w,3,-w,dark);break
 case 'rain':for(let i=0;i<21;i++){let v=f(.95,i*.47);ln(i*3-36-v*5,v*55-39,i*3-37-v*5,v*55-37,'#8da8e4')}ln(0,0,0,-34,cream);for(let i=-22;i<=22;i++){let g=R(10*Math.sqrt(1-i*i/484));rect(i,-30-g,1,g+1,abs(i)<10?'#ffb863':'#eb745a')}break
 case 'bubble':for(let i=0;i<4;i++){let v=f(.47,i*.25);dot(c,x+v*13,y-23*v,3,aqua);dot(c,x+v*13,y-23*v,2,'#957abd');rect(v*13-1,-23*v-1,1,1,cream)}break
 case 'flower':{let h=14*sin(t*PI);rect(0,-h,1,h,aqua);for(let i=0;i<5;i++)dot(c,x+cos(i*1.26)*3,y-h+sin(i*1.26)*3,2,pink);dot(c,x,y-h,2,gold);break}
 case 'star':sparkle(c,x,y,4,gold);sparkle(c,x+3,y-4,1);break
 case 'paw':dot(c,x,y,3,pink);for(let i=-1;i<=1;i++)dot(c,x+i*3,y-5+abs(i),1,pink)
 }
}
// All positions are in design pixels, measured from the contact plane.
const mix=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],t)),rad=d=>d*PI/180
function curve(x,...frames){
 let i=0;while(i<frames.length-2&&x>frames[i+1][0])i++
 let a=frames[i],b=frames[i+1],t=cl((x-a[0])/(b[0]-a[0]))
 return lerp(a[1],b[1],ease(t))
}
function breath(t,id,slow=1){
 let T=slow*(3.93+((id*7)%11)*.068),u=(t/T+.051*sin(t*.89+id)+id*.335)%1
 if(u<0)u+=1
 return curve(u,[0,0],[.377,1],[.412,.994],[.93,0],[1,0])*(.955+.045*sin(.76*t+id))
}
Object.assign(durations,{0:8,2:4.5,3:7.5,4:21,5:16,6:6.3,7:4.4,12:3.7,13:4.1,14:4.2,24:4.8,25:3.8,26:3.8,27:5.3,28:4.2,30:2.2,44:5.2})
function animate(p,time,auto=false,variation=''){
 let {m,id,t,s}=p
 const ramp=(a,b)=>ease((s-a)/(b-a)),span=(a,b,c,d)=>ramp(a,b)-ramp(c,d),val=(...frames)=>curve(s,...frames),shift=(i,x,y,f)=>p.hands[i]=mix(p.hands[i],[x,y],f),quiet=[0,1,2,3,4,5,6,7,9,10,11,12,13,15,16,17,18,19,20,22,24,25,26,27,28,30,32,33,37,38,39,40,41,42,44,45]
 let baseBreath=breath(time,id,.85), blink=((time+.317*id)%3.98),normalBlink=curve(blink,[0,0],[.09,1],[.13,1],[.255,0])
 p.breath=baseBreath;p.close=normalBlink;p.time=time;p.drift=.36*sin(time*1.34+id)*sin(PI*t);p.bob*=.28
 if(p.eye==='shut'&&((s+.527*id)%2.72<.115))p.eye=''
 if(quiet.includes(m))p.fx=[]
 if([0,2,3,4,5,6,7,12,13,26,27,28,30,24,25,44].includes(m)){
 Object.assign(p,{bob:0,x:0,y:0,sit:0,lie:0,lean:0,nod:0,eye:'',lip:'',look:0,legs:[[-4,0],[5,0]],hands:[[-8,-12],[9,-12]],blush:0,fx:[]})
 }
 p.relax=0;p.press=0;p.rest=0;p.slide=0;p.wrist=0;p.tuck=0;p.sigh=0;p.drop=0;p.grip=0
 if(m===0){p.nod=.038*sin(time*1.36);p.look=span(2,2.35,3.23,3.5)*-1;p.lean=.045*sin(time*.88+id)}
 if(m===2){
 let a=span(.3,1.7,2.05,3.6),q=span(.8,1.45,2.05,3.3),release=span(2.15,3.13,3.5,4.5)
 p.breath=lerp(baseBreath,1.32*a,span(0,.6,3.5,4.5))
 p.nod=-.34*q+.27*release;p.lean=-.12*a+.15*release;p.close=max(p.close,span(.6,1.1,3.14,3.97));p.yawn=q
 shift(0,3,-25,span(.35,1.3,2.45,3.73));shift(1,13,-20,a);shift(1,9,-35,span(1,1.92,2.11,3.26))
 }
 if(m===7){
 let a=span(.16,1.66,2.1,3.9),q=span(.85,1.7,2.22,3.25)
 p.lean=-.11*a+.1*span(2.2,2.95,3.08,4.2);p.nod=-.18*q;p.close=max(p.close,a);p.breath=lerp(baseBreath,1.27*q,a)
 for(let i=0;i<2;i++){shift(i,i?16:-16,-25,a);shift(i,i?6:-4,-36,q)}}
 if([3,4,5,6].includes(m)){
 const up=m===6,chair=m===3,deep=m===5,soloRest=variation==='rest',drowse=variation==='drowse'
 let slow=1+id%3*.046,sec=s/slow
 let rise=up?s:(!soloRest&&!auto&&m!==3?s-(durations[m]-4.45):-10)
 let down=up||soloRest?10:sec
 let l=(a,b)=>ease((down-a)/(b-a)),r=(a,b)=>ease((rise-a)/(b-a)),sit=l(.32,1.52)*(1-r(2.25,3.69))
 let droop=l(.14,.53)-l(.62,1.42),settle=l(1.07,1.53)-l(1.53,2.17),sag=l(1.84,2.99)*(1-r(1.75,2.54)),lift=r(2,2.63)-r(2.63,3.81)
 let lay=l(2.82,4.58)*(1-r(.48,2.06)),tired=l(1.75,2.89)*(1-r(.4,1.01)),sigh=l(4.12,5.21)-l(5.35,6.87)
 if(chair||drowse){
 lay=0;sit*=1-ramp(5.85,7.27);let b=span(2.1,3.36,3.68,4.11),c=span(4.2,5.42,5.54,5.91)
 tired=(b+c)*.97;sag=.85*(b+c);lift=span(5.59,6.18,6.3,7.38);sigh=0
 }
 p.sit=sit;p.lie=lay;p.relax=lay;p.tuck=sag;p.sigh=sigh;p.press=settle+lift;p.wrist=l(.78,1.55)*(1-r(2.7,3.39))*sit
 p.lean=.35*droop+.13*sin(PI*sit)+.13*settle+.11*sag+.43*lift-.075*sit
 p.nod=.17*droop+.19*settle+.23*sag+.1*sit+.16*lift
 p.close=max(normalBlink,tired,settle*.77)
 p.melt=l(3.2,4.8)*(1-r(0,1.63))
 p.roll=+(!soloRest)*span(7.3,8.62,10.3,12.6)*(deep?1:.47)
 p.snooze=lay
 let dreamy=deep?span(6.7,7.48,8.1,8.86)+span(9.3,9.61,9.75,10.16):0
 p.twitch=dreamy*sin(s*13)*.94;p.lip=dreamy>.35?'smile':''
 p.breath=lerp(baseBreath,breath(time,id,1.04),sit)
 p.breath=lerp(p.breath,1.25*sigh,((!up&&!soloRest)?l(3.68,4.78)-l(6.2,7.76):0))
 p.stretch=up?r(3.5,4.44)-r(4.72,6.11):0;p.nod-=.2*p.stretch
 shift(0,-12,-33,p.stretch);shift(1,12,-35,p.stretch)
 p.close=max(p.close,p.stretch)
 if(up){p.rub=span(1.12,1.88,2.38,3.54);p.close=max(p.close,p.rub)}
 }
 if(m===12||m===13){
 let shock=span(.38,.565,.7,1.45),hold=span(.45,.74,1.57,2.99),brace=span(.48,.75,.83,1.47),tension=span(.44,.6,1.76,3.06)
 p.recoil=-4.2*hold+.63*brace;p.x=0;p.lean=-.24*shock+.15*brace-.11*hold;p.nod=.12*shock+.17*brace
 p.sit=.27*brace+.08*hold;p.breath=lerp(baseBreath,1.17*shock+.37*hold,tension)
 p.close=max(p.close,span(.31,.372,.39,.47),span(1.74,1.81,1.88,2));p.eye=s>.44&&s<1.61?'shock':''
 p.lip=s>.55&&s<1.22?'o':'';p.grip=hold
 const retreat=span(.39,.61,2.55,2.84),follow=span(.65,.91,2.1,2.43)
 p.legs[0]=[-4-5*retreat,-2.35*sin(PI*retreat)]
 p.legs[1]=[5-3*follow,-1.92*sin(PI*follow)]
 shift(0,-9,-18,shock);shift(1,13,-21,shock);shift(0,-1,-23,tension);shift(1,9,-24,hold)
 p.look=span(1.42,1.55,2.08,2.23)
 if(m===13){let q=span(.78,1.2,2.26,3.54);p.sit+=q*.43;p.lean+=.25*q;p.close=max(p.close,q);shift(0,-6,-31,q);shift(1,9,-31,q);p.nod+=q*.17+.025*q*sin(14*s)}
 }
 if(m===26||m===27||m===28){
 let trip=m===26,slip=m===28,plant=span(.14,.69,1.12,trip?2.25:2.84),catchFoot=span(.56,.91,.99,1.45)
 let hit=span(.81,1.086,1.1,1.47),hurt=span(.85,1.05,1.47,2.26),check=span(1.6,2.23,2.71,3.43)
 let end=slip?3.91:4.98,stand=span(end-1.56,end-1.09,end-.89,end)
 let fall=trip?0:span(.66,1.09,end-1.14,end-.1)
 p.x=trip?6*plant:9*span(.18,1.11,end-.99,end)
 p.nod=.33*hit-.16*check+.11*plant+.15*stand
 p.lean=trip?.5*plant-.27*catchFoot:((slip?-.49:.5)*catchFoot-.2*fall+.39*hit+.24*hurt+.55*stand)
 p.sit=trip?.32*hit+.13*plant:fall
 p.wrist=fall*span(1.13,1.61,end-1,end-.22);p.press=stand+hit
 p.slide=slip?fall:0;p.drop=fall;p.look=-check
 p.legs[0]=[-4-plant*2,-4*catchFoot];p.legs[1]=[5+plant*3,-3*span(.1,.38,.43,.7)]
 p.eye=catchFoot>.32?'shock':'';p.close=max(p.close,hurt);p.blush=check;p.lip=hurt>.4?'w':''
 shift(0,-13,-19,catchFoot);shift(1,15,-25,catchFoot);p.grip=check
 if(trip){shift(0,1,-21,span(1.46,2.1,2.61,3.35));p.nod+=.14*span(1.51,2.2,2.73,3.41)}
 }
 if(m===30){let v=cl((s-.49)/.87),prep=span(.1,.43,.44,.54),land=span(1.32,1.47,1.5,2.01)
 p.y=-17*4*v*(1-v);p.sit=.45*prep+.51*land;p.lean=.23*(prep+land);p.nod=.19*land-.1*prep;p.close=max(p.close,.97*land)
 p.legs[0][1]=-4*span(.5,.81,.89,1.27);p.legs[1][1]=-2*span(.55,.88,.91,1.28)
 for(let i=0;i<2;i++){shift(i,i?14:-12,-13,prep);shift(i,i?14:-14,-29,span(.33,.71,1.04,1.69))}}
 if(m===24||m===25){
   const k=stridePose(p)
   p.x=0;p.y=0;p.hands=k.hands;p.lean=k.lean;p.nod=k.nod;p.gait=k.active;p.bob=k.bob
   p.look=-span(durations[m]*.43,durations[m]*.52,durations[m]*.79,durations[m]*.96)
 }
 if(m===44){let hug=span(.47,1.67,3.42,4.81),fold=span(1.12,1.95,3.18,4.16)
 p.x=18.8*hug;p.lean=.06*hug;p.nod=-.14*fold;p.close=max(p.close,fold);p.blush=fold
 for(let i=0;i<2;i++){shift(i,13,-19-(i?3:0),hug);p.legs[i][1]=-2.2*abs(sin(hug*TAU+i*PI))*min(1,hug*10)}
 p.hug=fold
 }
 if(m===14){p.fx=p.fx.slice(0,1);p.nod=.12*span(.38,1,1.42,2.07)-.09*span(1.53,2.12,2.55,3.9)}
 if(m===16){p.y=0;p.bob=.9*abs(sin(s*7))*sin(PI*t);p.lean=.18*sin(PI*t)+p.bob*.064}
 if(p.eye==='shut'){p.close=1;p.eye=''}
 p.seat=([3,4,5,6,28,29,31].includes(p.m))?p.sit:0
 return p
}
function detail(p,variant){
 let s=p.s,t=p.t,id=p.id
 let f=(a,b)=>ease((s-a)/(b-a)),span=(a,b,c,d)=>f(a,b)-f(c,d)

 if(p.m===45){
 let q=span(.2,.84,1.54,2.45),reach=span(.52,1.02,1.23,1.85),tap=span(.92,1.06,1.1,1.28)
 p.x=12*q;p.lean=.065*q-.058*tap
 p.hands[0]=[-8+q*3,-12-q*4]
 p.hands[1]=mix([9,-12],[15.75,-28+tap*.8],reach)
 p.legs[1][1]=-2.75*sin(q*PI)
 p.legs[0][1]=-1.68*sin(reach*PI)
 p.fx=[];p.nod=-.08*reach
 }
 if(p.m===39||p.m===40){
 let q=span(.23,.52,.69,1.05),r=span(1.03,1.3,1.44,1.89)
 p.lean=.044*(q+r)
 if(p.m===39){p.nod=.22*q+.15*r;p.close=max(p.close,q);p.eye=''}
 else{p.nod=-.05*q+.045*r;p.look=q-r;p.x=0;p.drift=1.1*(q-r);p.eye=''}
 }
 if(p.m===16){p.lean=.17*span(.21,.63,1.77,2.64);p.nod=-.12*span(.2,.43,1.21,1.57)+p.bob*.12}
 if(p.m===17){p.fx=[];p.nod=.26*span(.2,1,2.52,3.37);p.hands[0]=mix([-8,-12],[0,-28+sin(s*4)*.75],span(.37,1,1.65,2.93))}
 if(p.m===19||p.m===9||p.m===15)p.x*=.26
 if(p.m===46)p.hands[0][1]=lerp(-12,-18+sin(s*12)*.35,span(.12,.7,3.24,3.86))
 if(p.m===27){
   // Reach, brace, absorb the impact, rock back onto a knee and step up.
   const down=span(.58,1.05,3.53,4.62),plant=span(.62,.973,1.69,2.44)
   const dip=span(.96,1.12,1.14,1.43),push=span(1.37,1.65,1.73,2.12)
   const load=span(2.89,3.53,3.59,4.42),settle=span(4.42,4.64,4.68,5.23)
   const reach=span(.34,.83,1,1.43)
   p.kneel=down;p.sit=down;p.plant=plant;p.drop=0;p.wrist=0
   p.bob=2.8*dip-1.13*push+1.33*load+.84*settle
   p.lean=.34*span(.12,.6,.67,1.05)+.14*down+.68*plant+.21*dip-.085*push+.39*load-.07*settle
   p.nod=-.32*plant+.29*span(1.01,1.17,1.21,1.6)-.17*span(1.58,2.09,2.5,2.98)+.095*load+.07*settle
   p.close=max(p.close,span(.9,1.04,1.36,1.73),span(3.45,3.56,3.68,3.9))
   p.eye=s>.49&&s<.94?'shock':'';p.lip=s>.57&&s<.96?'o':dip>.2?'w':''
   p.x=0;p.press=dip*.58;p.look=-span(2.28,2.45,2.9,3.14)
   p.advance=6.2*span(.16,1.12,1.46,2.5)+4.5*span(1.46,2.5,3.87,4.97)+1.55*load
   p.legs=[[-4,0],[5,0]]
   p.hands=[mix([-8,-12],[3,-18],reach),mix([9,-12],[16,-20],reach)]
 }
 if(p.m===3){
 let u=span(.95,1.53,5.42,6.24);p.wrist=lerp(p.wrist,1,u);p.onKnee=u
 }
 if(variant==='nap'){
 let u=span(.3,1.72,12.71,14.36),q=span(1.79,4,4.33,4.89),j=span(5.92,8.38,11.05,12.23)
 p.sit=u;p.wrist=u;p.onKnee=span(1.45,2.09,11.89,12.83)
 p.lean=.32*(f(.09,.62)-f(.7,1.49))+.15*q+.37*j+.41*span(12.01,12.87,13.06,14)
 p.nod=.04*u+.48*q+.44*j-.18*span(4.47,4.82,4.85,5.56)
 p.close=max(p.close,q*1.27,j*1.4);p.breath=breath(p.time,id,1.12)
 p.press=span(.78,1.7,1.78,2.37);p.tuck=q+j
 }
 if(variant==='curl'){
 p.curl=p.lie*(.88+.11*sin(p.time*1.17));p.roll=1;p.sigh=0
 }
 if(variant==='startle'){
 let q=span(1.43,1.8,2,3.42)
 p.lie=1-f(1.48,1.96);p.sit=1-f(4.65,5.94);p.relax=p.lie
 p.melt=p.lie;p.wrist=p.sit;p.sigh=0;p.stretch=0;p.rub=0;p.tuck=0
 p.nod=.29*span(1.45,1.72,1.83,2.2)-.16*q
 p.lean=.58*span(1.69,2,2.07,2.44)-.12*q+.39*span(4.2,4.71,4.84,5.97)
 p.close=max(1-f(1.31,1.45),span(2.8,2.92,3,3.13),span(3.31,3.45,3.47,3.58))
 p.eye=q>.55?'shock':'';p.lip=q>.66?'o':'';p.look=span(2.33,2.44,2.9,3.01)-span(3.2,3.35,4,4.28)
 p.breath+=.58*q
 }
 p.seat=([3,4,5,6,28,29,31].includes(p.m))?p.sit:0
 return p
}
const models=people.map(d=>{let c=canvas(32,48);src(c,d,0,0,32,48);return c.canvas})
const add=(v,x,y)=>[v[0]+x,v[1]+y],toward=(v,u,h)=>[v[0]+h*(u[0]-v[0]),v[1]+h*(u[1]-v[1])]
// Only the long strands belong to the rear hair layer. Never take a sleeve with them.
const strands=new Map()
for(let id of [2,7,12]){
 const strand=canvas(32,48),d=people[id]
 for(let y=16;y<34;y++)for(let x=0;x<10;x++){
   let color=d.grid[y][x]
   if('abcdefg'.includes(color))box(strand,x,y,1,1,'#'+d.p[color])
 }
 strands.set(id,strand.canvas)
}
// Each foot has a list of world-space landing points. The stance interval is
// invariant under hip sway, so the supporting shoe doesn't slide as weight shifts.
function stridePose(p){
 const running=p.m===25,count=running?12:8,reach=running?17:13
 const time=cl((p.t-.03)/.94)*count,idx=min(count-1,Math.floor(time)),u=time-idx
 const center=n=>reach*sin(PI*cl(n/count))**2
 const active=ease(time/.6)*ease((count-time)/.6)
 const sign=idx%2===0?1:-1
 const phase=ease((u-.06)/.86)
 const lift=Math.sin(PI*phase),bias=Math.sin(Math.PI*time)
 const dir=cos(PI*time/count),bounce=cos(TAU*(time-.12))
 const foot=(i,n)=>{
   const origin=i?5:-4
   if(n<0||n>=count-2)return origin
   return origin+R(center(n+1.5))
 }
 const legs=[],hands=[],rot=[]
 for(let i=0;i<2;i++){
   const side=i?1:-1
   const last=idx-((side===sign)?2:1)
   const start=foot(i,last),end=foot(i,idx)
   const swing=(side===sign)
   const toe=swing?lift:0
   const forward=swing?lerp(start,end,phase):start
   const arc=toe*((running?2.35:1.35)*sin((u-.47)*PI)*dir+.45*side)
   legs.push([forward+arc,-3-toe*(running?6.1:3.65)])
   rot.push(toe*((running?.47:.27)-.52*(2*phase-1)*dir))
   const pendulum=side*cos(PI*(time-.075))
   hands.push([(i?9:-8)+(running?5.7:3.9)*pendulum*active,
    -12-(running?4.75:1.7)*active-(1.45*pendulum*pendulum+.65*pendulum)*active])
 }
 const hip=center(time)-bias*(running?1.18:1.62)
 return {legs,hands,rot,hip,active,lean:(.03+(running?.21:.105)*dir)*active,
   bob:active*((running?1.22:.87)*bounce+.2),nod:active*(-.055*dir+.031*cos(TAU*(time-.21)))}
}
// Positions stay in design space until the raster pass. Each contact has its own path.
function joints(p){
 const {m,lean,breath:b,press,s,slide}=p,L=cl(p.lie),sit=cl(p.sit),curl=cl((p.curl||0)/.85)
 const seated=cl(p.seat??0),fall=cl(p.kneel??0),run=m===25,gait=p.gait||0
 const rest=ease(L),support=cl(p.wrist)
 const walk=p.stride||((m===24||m===25)?stridePose(p):null)
 const x=lerp((p.recoil||0)+p.drift*.5-1.9*seated-.9*sin(seated*PI)-1.7*(sit-seated-fall)+(p.advance||0)+(walk?walk.hip*gait:0),3,L)
 const y=lerp(-14+10.05*seated+.61*sin(seated*PI)+6.1*fall+7.9*(sit-seated-fall)+p.bob*.65,-5,L)
 const H=[x,y]

 const rise=(a,b)=>ease((s-a)/(b-a))
 const pulse=(a,b,c,d)=>rise(a,b)-rise(c,d)
 const spine=lerp(.88*lean,-1.34,L)
 const r=abs(spine)<.046?0:R(spine*16)/16
 const length=12+L+(.8*b-.54*press)*(1-L)
 const body=(x,y)=>add(H,x*cos(spine)+y*sin(spine),x*sin(spine)-y*cos(spine))
 const neck=body(0,length)
 const ang=lerp(.52*lean+p.nod,-PI/3,L)-.13*L*(1-L)
 const shoulders=[],hands=[],knees=[],ankles=[],boots=[],elbows=[],thigh=[]
 for(let i=0;i<2;i++){
   const side=i?1:-1
   const bearing=pulse(.65,.94,1.74,2.37)*fall
   const socket=body(side*(5.25-3.25*rest),length-3.35)
   // The shoulders turn toward profile as the palms land. The nearer
   // shoulder drops into the load instead of extending the forearm.
   const shoulder=mix(socket,add(body(side*2.25,length-4.25),0,i?.1:1.44),bearing)
   // A free hand hangs with gravity. When raised, it turns with the rib cage.
   const [hx,hy]=p.hands[i],u=hx-side*5,v=hy+23
   const turn=spine*(.18+.65*ease((11-v)/11))*(1-L)
   let wrist=add(shoulder,u*cos(turn)-v*sin(turn),u*sin(turn)+v*cos(turn))
   let contact=cl(max(support,p.drop*(1-fall)))*(1-(p.onKnee||0))*(1-(p.rub||0))
   const lower=ease((seated-.29)/.63)
   const release=i?ease(L/.8):ease((L-.44)/.44)
   if(seated>0)wrist=mix(wrist,i?[8,-11]:[-11,-2],lower*.9*(1-(p.rub||0)))
   wrist=mix(wrist,i?[8,-11+p.drop]:[-11,-2],contact)
   if(!i&&p.rub)wrist=mix(wrist,body(4,length+4),p.rub)
   if(p.onKnee)wrist=mix(wrist,i?[10,-10]:[3,-10],p.onKnee)
   if(fall){
     const down=pulse(.69,.98,1.60,2.2)
     const brace=pulse(2.37,2.98,3.56,4.35)
     const free=mix(add(H,i?8:-6,i?-2:.74),i?[16,-9]:[11,-11],brace)
     const grip=mix(free,i?[22,-2]:[12,-2],down)
     wrist=mix(wrist,grip,ease(fall*1.23))
   }
   wrist=mix(wrist,i?body(3,1):mix(body(4,6),body(1,12),curl),release)
   let vx=wrist[0]-shoulder[0],vy=wrist[1]-shoulder[1],dist=Math.hypot(vx,vy)
   if(dist>13.25){
     const locked=max(contact*ease((seated-.75)/.2),bearing,release)
     wrist=mix(shoulder,wrist,lerp(13.25/dist,1,locked))
     dist=Math.hypot(wrist[0]-shoulder[0],wrist[1]-shoulder[1])
   }
   // Keep the elbow on the visible side of the chest, with a soft bend at full reach.
   const depth=Math.sqrt(max(0,6.36**2-min(dist,12.72)**2/4))
   const poleX=side*(.45+.46*ease((10-vy)/8))
   const poleY=.24+.88*ease((10-vy)/8)
   let elbow=add(mix(shoulder,wrist,.5),depth*poleX*.82,depth*poleY*.73)
   if(!i)elbow=mix(elbow,[-9.8,-7.1],contact*.84)
   if(fall){
     const planted=pulse(.73,.96,1.62,2.29)
     const mid=mix(shoulder,wrist,.54)
     const flex=2.35+2.3*pulse(.96,1.14,1.16,1.48)
     elbow=mix(elbow,add(mid,-flex,.65),planted*fall)
   }
   elbow=mix(elbow,i?body(4,5):mix(body(-3.4,6),body(-3,9),curl),release)
   // Project the bend onto the interval shared by the upper and lower arm.
   // Shorter projected lengths are allowed because a fist can point at the camera.
   const armLen=Math.hypot(shoulder[0]-wrist[0],shoulder[1]-wrist[1])
   const armMid=mix(shoulder,wrist,.5)
   const legal=max(7.03,armLen*.5+.03)
   let limit=1
   for(let joint of [wrist,shoulder]){
     const a=elbow[0]-armMid[0],b=elbow[1]-armMid[1],c=armMid[0]-joint[0],d=armMid[1]-joint[1]
     const dot=a*c+b*d,sum=a*a+b*b
     if(sum>1e-6)limit=min(limit,(Math.sqrt(max(0,dot*dot+sum*(legal*legal-c*c-d*d)))-dot)/sum)
   }
   elbow=mix(armMid,elbow,limit)
   const thighRoot=add(H,side*lerp(3.95,1.95,max(seated,fall))*(1-.1*gait)*(1-L),i?-.45:0)
   let ankle=add(p.legs[i],0,-3),boot=0
   if(walk){
     ankle=mix(ankle,walk.legs[i],gait)
     boot=walk.rot[i]*gait
   }
   // Only the actual seated path extends both feet forward. A crouch leaves them planted.
   if(seated){
     let extend=ease((seated-(i?.28:.57))/(i?.72:.43))
     const slideAmt=slide*4
     ankle=mix(ankle,[i?11.6+slideAmt:7+slideAmt,i?-5:-3],extend)
     ankle[1]-=sin(PI*extend)*(i?1.8:0)
     boot=-(i?.96:.84)*extend
   }
   let span=Math.hypot(ankle[0]-thighRoot[0],ankle[1]-thighRoot[1])
   const bend=Math.sqrt(max(0,1-min(1,span/11.35)**2))
   let knee=add(mix(thighRoot,ankle,.48),bend*(2.6+1.15*gait),-bend*1.6)
   if(seated){
     let k=ease(seated)
     knee=mix(knee,[i?6.65+slide*3.4:2.1+slide*3.4,i?-9.6+slide*2.7:-9.2+slide*2.8],k)
   }
   if(walk){
     const high=cl((-ankle[1]-3)/4)
     knee[0]+=1.24*high;knee[1]-=1.3*high
   }
   if(m===27){
     const step=pulse(.19,.58,4.49,5.09),fold=pulse(.6,1.05,1.96,2.76)
     const roll=pulse(.69,1.03,3.66,4.34)
     const raise=sin(PI*fold),arc=sin(PI*roll)
     ankle=i?[5+8*step-7*fold,-3-2.6*sin(PI*step)-fold-2.9*raise]:[-4-.7*arc,-3-1.4*arc]
     boot=i?.78*fold-.26*sin(PI*step):roll*.95
     const mid=add(mix(thighRoot,ankle,.52),1.6*step,-.7*step)
     const bent=i?mix([11.65,-10.2],[11,-3],fold):[4,-3]
     knee=mix(mid,bent,fall)
   }
   const draw=cl(curl+.12*(p.roll||0))
   knee=mix(knee,i?[9-4*draw,-9-4*draw]:[10-5*draw,-5-5*draw],L)
   ankle=mix(ankle,i?[16-4*draw,-7]:[17-6*draw,-3-draw],L)
   boot=lerp(boot,-PI/2+(!i?.28*draw:0),L)
   shoulders.push(shoulder);elbows.push(elbow);hands.push(wrist)
   thigh.push(thighRoot);knees.push(knee);ankles.push(ankle);boots.push(boot)
 }
 return {H,neck,ang,shoulders,hands,elbows,ankles,knees,boots,thigh,air:L*b,r,length}
}
// Sprites, including tilted limbs, are always rasterized in the original 1:1 grid.
const pix=document.createElement("canvas").getContext("2d",{willReadFrequently:true}),shade=canvas(112,96),ink=canvas(112,96),keyline='#100e20'
pix.canvas.width=112;pix.canvas.height=96;pix.imageSmoothingEnabled=false
const patchCanvas=canvas(32,32)
const sampler=canvas(52,52),sliceBuf=sampler.createImageData(52,52),targets=new Uint32Array(sliceBuf.data.buffer)
const stillPixels=new Map(models.map(img=>[img,new Uint32Array(img.getContext('2d').getImageData(0,0,32,48).data.buffer)]))
const maps=new Map()
function rasterPose(c,img,bounds,x,y,ox,oy,theta){
 const [a,b,w,h]=bounds,main=img===heads.canvas
 let k=[a,b,w,h,ox,oy,theta,main].join('/')
 const src=stillPixels.get(img)||new Uint32Array(img.getContext('2d').getImageData(0,0,img.width,img.height).data.buffer)
 let table=maps.get(k)
 if(!table){
  // Area votes select an existing cell colour, never a weighted average of colours.
  const turn=Math.cos(theta),lift=Math.sin(theta),rows=[]
  for(let yy=-24;yy<=24;yy++)for(let xx=-24;xx<=24;xx++){
    let u=(xx+.5)*turn+(yy+.5)*lift+ox,v=(yy+.5)*turn-(xx+.5)*lift+oy
    if(u<-.75||v<-.75||u>w+.75||v>h+.75)continue
    let cells=[]
    for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
      let X=Math.floor(u+(i*turn+j*lift)/3),Y=Math.floor(v+(-i*lift+j*turn)/3)
      cells.push(X<0||Y<0||X>=w||Y>=h?-1:(Y+b)*img.width+a+X)
    }
    rows.push((25+yy)*52+25+xx,...cells)
  }
  table=Int16Array.from(rows);maps.set(k,table)
 }
 targets.fill(0)
 for(let i=0;i<table.length;i+=10){
   let mid=src[table[i+5]]||0,chosen=mid,best=0,n=0
   for(let j=1;j<10;j++)n+=!!src[table[i+j]]
   if(n<5)continue
   for(let j=1;j<10;j++){
     let px=src[table[i+j]]
     if(!px)continue
     let score=px===mid?1.05:0
     for(let l=1;l<10;l++)if(px===src[table[i+l]])score++
     if(score>best){chosen=px;best=score}
   }
   targets[table[i]]=chosen
 }
 if(main)tidyHair(targets,theta)
 sampler.putImageData(sliceBuf,0,0)
 c.drawImage(sampler.canvas,R(x)-25,R(y)-25)
}
function legacyStamp(c,img,bounds,x,y,ox,oy,theta,scale=1){
 const [a,b,w,h]=bounds
 if(theta===0){c.drawImage(img,a,b,w,h,R(x)-ox,R(y)-oy,w,h);return}
 let key=[...bounds,ox,oy,theta].join(','),indices=baseMaps.get(key)
 if(!indices){
  let co=cos(theta),si=sin(theta),arr=[]
  for(let j=-24;j<=24;j++)for(let i=-24;i<=24;i++){
   let u=Math.floor((i+.5)*co+(j+.5)*si+ox),v=Math.floor((j+.5)*co-(i+.5)*si+oy)
   if(u>=0&&u<w&&v>=0&&v<h)arr.push((j+25)*52+i+25,(b+v)*img.width+a+u)
  }
  indices=Int16Array.from(arr);baseMaps.set(key,indices)
 }
 const source=stillPixels.get(img)||new Uint32Array(img.getContext('2d').getImageData(0,0,img.width,img.height).data.buffer)
 targets.fill(0)
 for(let i=0;i<indices.length;i+=2)targets[indices[i]]=source[indices[i+1]]
 sampler.putImageData(sliceBuf,0,0)
 c.drawImage(sampler.canvas,R(x)-25,R(y)-25)
}
const baseMaps=new Map()
function stamp(c,img,bounds,x,y,ox,oy,theta,scale=1){
 const [a,b,w,h]=bounds
 if(theta===0){c.drawImage(img,a,b,w,h,R(x)-ox,R(y)-oy,w,h);return}
 if(theta===-Math.PI/2)return legacyStamp(c,img,bounds,x,y,ox,oy,theta)
 rasterPose(c,img,bounds,x,y,ox,oy,theta)
}
function tex(c,d,x,y,pattern,table={}){
 let rows=pattern.trim().split('/')
 for(let i=0;i<rows.length;i++)for(let j=0;j<rows[i].length;j++){
 let k=rows[i][j];if(k==='.')continue
 box(c,x+j,y+i,1,1,'#'+d.p[table[k]||k])
 }
}
function cleanHead(d,p,ang){
 const eyes=p.close>.68?'shut':p.close>.28?'half':p.eye
 head(d,{...p,eye:eyes})
 if(eyes==='half')for(let x of [16,22]){box(heads,x-1,14,4,3,'#'+d.p.y);box(heads,x-1,15,4,1,'#'+d.p[0]);box(heads,x,16,2,1,'#'+d.p[1])}
 if(p.yawn>.3)box(heads,19,18,2,p.yawn>.68?2:1,'#'+d.p.h)
 if(p.lie>.92)box(heads,19,18,2,1,'#'+d.p.n)
 return heads.canvas
}
// First composite a native sprite, then scale the completed frame exactly once.
// Stabilize isolated flecks in the rotated hair without touching facial features.
const localCopy=new Uint32Array(52*52)
function tidyHair(pixels,theta){
 localCopy.set(pixels)
 const co=cos(theta),si=sin(theta)
 for(let y=2;y<50;y++)for(let x=2;x<50;x++){
   let i=y*52+x,cell=localCopy[i]
   const v=(y-24.5)*co-(x-24.5)*si+20,u=(x-24.5)*co+(y-24.5)*si+16
   if(v>12&&u>9)continue
   const a=localCopy[i-52],b=localCopy[i+52],c=localCopy[i-1],d=localCopy[i+1]
   if(cell&&!a&&!c&&!d&&b&&localCopy[i+51]&&localCopy[i+53]&&localCopy[i+50]&&localCopy[i+54]){
     pixels[i]=0
   }else if(!cell){
     if(a&&b&&(c||d))pixels[i]=c||d
     else if(c&&d&&(a||b))pixels[i]=a||b
   }else if(cell!==a&&cell!==b&&cell!==c&&cell!==d&&a&&b&&c&&d){
     if(a===c&&a===d||a===b&&(a===c||a===d))pixels[i]=a
     else if(b===c&&b===d)pixels[i]=b

   }
 }
}
// Join corner-only contacts and seal pinholes before drawing one continuous outline.
const near4=[-112,1,112,-1],queue=new Uint16Array(112*96),marks=new Uint16Array(112*96)
function joinCells(c){
 const data=c.getImageData(0,0,112,96),a=new Uint32Array(data.data.buffer)
 let changed=false
 for(let i=113;i<a.length-113;i++){
   if(a[i])continue
   let l=a[i-1],r=a[i+1],u=a[i-112],d=a[i+112]
   if(l&&r&&(u||d)||u&&d&&(l||r)){
     a[i]=l===r&&l?l:u===d&&u?u:d||u;changed=true
   }else if(d&&((l&&!a[i+111])||(r&&!a[i+113]))){
     a[i]=d;changed=true
   }
 }
 // Decorative particles are drawn separately, so disconnected specks can't be effects.
 let label=0,largest=0,best=0
 marks.fill(0)
 for(let i=0;i<a.length;i++)if(a[i]&&!marks[i]){
   let end=1;queue[0]=i;marks[i]=++label
   for(let j=0;j<end;j++){
     let n=queue[j]
     for(let k=0;k<4;k++){let v=n+near4[k]
       if(a[v]&&!marks[v]){marks[v]=label;queue[end++]=v}
     }
   }
   if(end>largest){best=label;largest=end}
 }
 if(label>1)for(let i=0;i<a.length;i++)if(a[i]&&marks[i]!==best){a[i]=0;changed=true}
 if(changed)c.putImageData(data,0,0)
}

// Lift the arm, sleeve, chest and buttons by the same number of cells. Only
// the two outside edges taper, where fabric meets the collar and waist.
function expandChest(c,amount){
 const lift=R(2.15*amount)
 if(!lift)return
 const img=c.getImageData(46,56,15,20),a=new Uint32Array(img.data.buffer)
 for(let x=0;x<15;x++){
   const offset=min(lift,x,14-x)
   if(!offset)continue
   for(let y=0;y<19;y++){
     const step=min(offset,max(0,17-y))
     a[y*15+x]=a[(y+step)*15+x]
   }
 }
 c.putImageData(img,46,56)
}

// The outer line belongs to the whole figure. Interior marks only land
// on an existing opaque pixel behind the moving shape.
const faceMask=canvas(112,96),faceOverlay=canvas(112,96)
const cut=canvas(112,96),lineMask=canvas(112,96)
const cardinal=[[0,-1],[1,0],[0,1],[-1,0]],outer=[...cardinal,[1,1],[1,-1],[-1,1],[-1,-1]]
const rim=canvas(112,96)
const inkInside='#0b0719',inkOutside='#090718'
function onTop(base,fn,dirs=cardinal){
 cut.setTransform(1,0,0,1,0,0)
 cut.clearRect(0,0,112,96)
 cut.translate(56,76)
 fn(cut)
 lineMask.clearRect(0,0,112,96)
 lineMask.drawImage(cut.canvas,0,0)
 lineMask.globalCompositeOperation='source-in'
 box(lineMask,0,0,112,96,inkInside)
 lineMask.globalCompositeOperation='source-over'
 base.save()
 base.setTransform(1,0,0,1,0,0)
 base.globalCompositeOperation='source-atop'
 for(let [x,y] of dirs)base.drawImage(lineMask.canvas,x,y)
 base.globalCompositeOperation='source-over'
 base.drawImage(cut.canvas,0,0)
 base.restore()
}

function sprite(p,k=1,rig=joints(p)){
 let c=pix,d=people[p.id],S=models[p.id],b=d.b,L=p.lie
 const C=k=>'#'+d.p[k],{H,neck,ang,shoulders,hands,elbows,ankles,knees,boots,thigh,air,r,length:len}=rig
 const trace=L>.95?-Math.PI/3:abs(ang)<.076?0:R(ang*14)/14
 const headAt=neck.map(R)
 const neutral=p.reference
 c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,112,96);c.save();c.translate(56,76)

 function lineS(a,z,k,w){line(c,...a,...z,C(k),w)}
 // Rounded, tapered sections share an opaque overlap at each joint.
 const legs=['1234','acde','ABCD','1234'][b],sleeve=['5678','BDEF','BDEF','BDEF'][b]
 function cloth(a,z,w,W,colors,shade=0,trim=''){
   const vx=z[0]-a[0],vy=z[1]-a[1],sq=vx*vx+vy*vy,len=Math.sqrt(sq)
   const left=Math.floor(min(a[0],z[0])-w-1),right=Math.ceil(max(a[0],z[0])+w+1)
   const top=Math.floor(min(a[1],z[1])-w-1),bottom=Math.ceil(max(a[1],z[1])+w+1)
   for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++){
     const dx=x+.5-a[0],dy=y+.5-a[1],u=sq?(dx*vx+dy*vy)/sq:0,t=cl(u)
     const nx=dx-vx*t,ny=dy-vy*t,dist=nx*nx+ny*ny,radius=lerp(w,W,t)
     if(dist>radius*radius)continue
     const light=(-.62*nx-.78*ny)/radius
     let idx=light<-.39?0:light<-.05?1:light<.53?2:3
     if(dist>(radius-.54)**2&&light<.4)idx=0
     let tone=colors[max(0,idx-shade)]
     if(colors===legs&&!shade&&light>.52&&b===2)tone='E'
     if(trim&&u>=0&&abs((1-u)*len-2.48)<.62)tone=trim[light<-.25?0:1]
     box(c,x,y,1,1,C(tone))
   }
 }
 function leg(i,front=false){
   const hip=thigh[i],k=knees[i],z=ankles[i]
   if(front){
     const reveal=ease((max(p.seat,p.kneel||0)-.22)/.61)
     if(!reveal)return
     c.save()
     const y=R(hip[1]+3-16*reveal)
     c.beginPath();c.rect(-40,y,80,40);c.clip()
   }
   cloth(hip,k,3.22,2.83,legs,i)
   cloth(k,z,2.8,2.47,legs,i)
   const rot=abs(boots[i]+PI/2)<.06?-PI/2:abs(boots[i])<.1?0:R(boots[i]*10)/10
   const crop=[[8,19,10,11,4,3],[7,19,10,10,5,3],[11,18,7,10,3,4],[9,19,8,10,4,3]][b]
   let anchor=[R(z[0]),R(z[1])]
   stamp(c,S,[crop[i],38,crop[i+2],8],...anchor,crop[i+4],5,rot)
   // Set the top edge of the boot apart from the shin, in boot coordinates.
   const mark=(u,v)=>[anchor[0]+R(u*cos(rot)-v*sin(rot)),anchor[1]+R(u*sin(rot)+v*cos(rot))]
   const cuff=b===2?-4:b===1?-3:-5
   const [ax,ay]=mark(-1,cuff),[bx,by]=mark(1,cuff)
   if(!i||b===2)line(c,ax,ay,bx,by,C(['6','d','q','E'][b]))
   if(b===2||b===0||b===3){
     // A short lit plane on the toe, always inside the original leather.
     const toe=i?2:1,source=mark(toe,1)
     box(c,source[0],source[1],1,1,C(b===2?'E':'D'))
     const next=mark(toe-1,1)
     box(c,next[0],next[1],1,1,C(b===2?'D':'C'))
   }
   if(front)c.restore()
 }
 function torso(){
   // The seam runs from the actual collar to the actual belt. Only a plain
   // middle row stretches, preserving the shape of trim, buttons and scarf.
   const tile=patchCanvas
   tile.clearRect(0,0,32,32)
   const n=R(len)
   const edge=['A','a','A','A'][b]
   for(let y=0;y<n+2;y++){
     const row=20+(y<7?y:max(6,y+12-n))
     const begin=y===0?-4:y<3?-5:-6,end=y===0?6:7
     for(let x=begin;x<end;x++){
       let v=d.grid[row][16+x]
       if(v==='.'||x< -4&&y>2&&b===0&&'5678'.includes(v))v=edge
       if(y>=4&&y<n-1&&(x===begin||x===end-1))v=edge
       box(tile,x+16,21-n+y,1,1,C(v))
     }
   }
   if(b===2)tile.drawImage(S,10,32,14,4,10,21,14,4)
   if(b===3)tile.drawImage(S,9,29,7,7,9,18,7,7)
   stamp(c,tile.canvas,[6,0,20,28],...H,10,21,r)
 }
 function upper(i){
   const start=shoulders[i],elbow=elbows[i]
   cloth(start,elbow,2.6,2.21,sleeve,i)
 }
 function lower(i){
   let e=elbows[i],z=hands[i]
   const glove=b===0||b===2,colors=['ACDE','BCDE','BCDE','BCDE'][b],trim=['jk','ij','qv','67'][b]
   cloth(e,z,2.21,1.96,colors,0)
   // A bright strip marks the wrist even in a foreshortened pose.
   const dx=e[0]-z[0],dy=e[1]-z[1],l=Math.hypot(dx,dy)
   if(l>2.8){
     const u=dx/l,v=dy/l,X=z[0]-.5+u*2.35,Y=z[1]-.5+v*2.35
     line(c,X+1.42*v,Y-1.42*u,X-1.42*v,Y+1.42*u,C(trim[1]))
   }
   const x=R(z[0])-2,y=R(z[1])-1
   const lift=p.m===36||p.m===47||p.m===45||p.m===37||p.m===21||p.m===7||p.m===35
   const palm=lift&&z[1]<-26||p.m===41&&p.t>.10&&p.t<.90
   if(palm){
     const pattern=glove?'.FF./GFEF/FEED/EDDCF/.CCB./.BA..':'.zz./zyyz/yyyy/xyyxx/.xxn./.hn..'
     const rows=pattern.split('/').map(t=>i?t.padEnd(5,'.').split('').reverse().join(''):t).join('/')
     tex(c,d,x-(i?1:0),y-2,rows)
   }else{
     const mitt=b===2?'.GF./FEDC/DECB/.BB.':'.FE./FEDC/CDBB/.BA.'
     tex(c,d,x,y,glove?mitt:'.zz./zyyx/xyyn/.nh.')
   }
 }
 function hair(neck,theta){
 if(!strands.has(d.id))return
 // Once the head approaches the floor, bend the loose ends along it.
 const rear=theta
 const trail=ease((L-.55)/.45)
 if(trail>0){
   const root=add(neck,-10*cos(theta)+3*sin(theta),-10*sin(theta)-3*cos(theta))
   let last=root
   const total=d.id===7?7:13
   for(let row=0;row<total;row++){
     const phase=row/(total-1)
     const a=theta+trail*phase*2.95
     const end=add(last,-sin(a),cos(a))
     end[1]=min(end[1],-2.8+phase)
     cloth(last,end,2.8-1.7*phase,2.8-1.7*phase,'bcde')
     last=end
   }
   return
 }
 const point=(a,x,y)=>add(neck,R(x*cos(a)-y*sin(a)),R(x*sin(a)+y*cos(a)))
 const root=point(theta,-10,-3),base=point(rear,-11,2)
 lineS(root,base,'b',4)
 lineS(root,base,'c',2)
 stamp(c,strands.get(d.id),[0,16,10,18],...neck,16,4,rear)
 }
 function skull(neck,theta){
 let img=cleanHead(d,p,theta)
 const simple=theta!==0&&(!p.eye||p.eye==='shut'||p.eye==='sad'||p.close>.68)
 let places=[]
 if(simple){
   // The eyes are redrawn as complete clusters so no isolated eyelid pixels flicker.
   for(let x of [16,22]){
     box(heads,x-1,14,4,3,C('y'))
     let u=x-15.5,v=-4.5
     places.push([R(neck[0]+u*cos(theta)-v*sin(theta)-.5),R(neck[1]+u*sin(theta)+v*cos(theta)-.5)])
   }
 }
 stamp(c,img,[0,0,32,20],...neck,16,20,theta)
 if(simple)for(let [x,y] of places){
   const closed=p.close>.68||p.eye==='shut'||p.eye==='sad'
   const half=p.close>.28||closed,col=C('0'),side=theta<0?-1:1
   if(half){
     if(abs(theta)<.4)box(c,x-1,y+1,3,1,col)
     else if(abs(theta)<.83){box(c,x-1,y+1,2,1,col);box(c,x,y+1+side,2,1,col)}
     else{box(c,x-side,y-1,1,2,col);box(c,x,y,1,2,col)}
     if(!closed)box(c,x,y,2,1,col)
   }else{
     let ax=x+R(sin(theta)),ay=y-R(cos(theta))
     if(abs(theta)<.4)box(c,ax-1,ay,4,1,col)
     else {box(c,ax-1,ay-side,2,1,col);box(c,ax,ay,2,1,col)}
     box(c,x,y,2,2,col);box(c,x,y,1,1,d.p[d.grid[15][16]]?C(d.grid[15][16]):col)
   }
 }
 }
 function idle(){
 let lift=(p.reference||p.m!==0)?0:ease((p.breath-.12)/.88),inhale=R(lift)
 c.drawImage(S,0,20,32,28,-16,-26,32,28)
 if(inhale){c.drawImage(S,0,20,32,9,-16,-27,32,9)}
 if(p.reference)c.drawImage(S,0,0,32,20,-16,-46,32,20)
 else skull([0,-26-inhale],0)
 }
 if(neutral)idle()
 else{
   const above=(fn,edges)=>onTop(pix,layer=>{c=layer;fn();c=pix},edges)
   const waist=H
   const twoHands=[2,7,8,9,10,12,13,14,15,16,18,19,20,21,23,30,34,35,38,41,42,43,44,45,46,47,48,49,50,52,53,54,56,61,62,63].includes(p.m)
   cloth(thigh[0],thigh[1],3.25,3.25,legs)
   cloth(neck,waist,4.2,4.85,'ABBC')
   cloth(shoulders[0],shoulders[1],2.44,2.44,'ABBC')
   upper(1)
   if(!twoHands)lower(1)
   leg(1)
   above(()=>leg(0))
   above(torso)
   if(max(p.seat||0,p.kneel||0)>.22)above(()=>leg(0,true),[[-1,0],[1,0],[0,1]])
   if(twoHands)above(()=>lower(1))
   above(()=>{upper(0);lower(0)})
   // Preserve a mask of the visible head; the forearm can cross it, but
   // never re-ink boundaries already defined on the sleeve or torso.
   above(()=>skull(headAt,trace))
   const face=faceMask
   face.clearRect(0,0,112,96)
   face.drawImage(cut.canvas,0,0)
   function frontOfFace(draw){
     // Draw only where the face actually covers the hand.
     if(!L&&min(hands[0][1],hands[1][1],elbows[0][1],elbows[1][1])>neck[1]+10)return
     const tmp=faceOverlay
     tmp.clearRect(0,0,112,96);tmp.drawImage(face.canvas,0,0)
     onTop(tmp,layer=>{c=layer;draw();c=pix})
     tmp.globalCompositeOperation='destination-in'
     tmp.drawImage(face.canvas,0,0)
     tmp.globalCompositeOperation='source-over'
     c.drawImage(tmp.canvas,-56,-76)
     face.clearRect(0,0,112,96)
     face.drawImage(tmp.canvas,0,0)
     // The head line is outside its fill. Restore the forearm through that last cell too.
     c.save();c.globalCompositeOperation='source-atop';c.drawImage(cut.canvas,-56,-76);c.restore()
   }
   // Restore the reaching arm in front of the face without drawing a ring at the elbow.
   if(twoHands && [7,13,15,21,35,56].includes(p.m))frontOfFace(()=>lower(1))
   frontOfFace(()=>lower(0))
   if(strands.has(d.id)){
     // The ponytail and the hairline share a contour.
     cut.setTransform(1,0,0,1,0,0);cut.clearRect(0,0,112,96);cut.translate(56,76)
     c=cut;hair(headAt,trace);c=pix
     // Outline just the shoulder and supporting arm against long hair.
     lineMask.clearRect(0,0,112,96)
     lineMask.drawImage(c.canvas,0,0);lineMask.globalCompositeOperation='source-in'
     box(lineMask,0,0,112,96,inkInside);lineMask.globalCompositeOperation='source-over'
     cut.save();cut.globalCompositeOperation='source-atop'
     cut.beginPath();cut.rect(-43,headAt[1]+2,86,60);cut.clip()
     for(let [u,v] of cardinal)cut.drawImage(lineMask.canvas,u-56,v-76)
     cut.restore()
     c.save();c.globalCompositeOperation='destination-over'
     c.drawImage(cut.canvas,-56,-76);c.restore()
   }

 }
 c.restore()
 if(p.rot&&!p.reference){
 let field=c.getImageData(0,0,112,96),buf=c.createImageData(112,96),src=new Uint32Array(field.data.buffer),out=new Uint32Array(buf.data.buffer)
 let theta=p.rot,co=cos(theta),si=sin(theta)
 for(let j=15;j<96;j++)for(let i=9;i<103;i++){
 let u=R((i-56)*co+(j-59)*si+56),v=R((j-59)*co-(i-56)*si+59+12*min(0,cos(p.rot)))
 if(u>=0&&u<112&&v>=0&&v<96)out[j*112+i]=src[v*112+u]
 }
 c.putImageData(buf,0,0)
 }
 if(!neutral&&L>.62)expandChest(c,air*ease((L-.62)/.38))
 if(!p.rot&&p.y>=-.2)c.clearRect(0,76,112,20)
 if(!p.reference)joinCells(c)
 shade.clearRect(0,0,112,96);shade.drawImage(c.canvas,0,0);shade.globalCompositeOperation='source-in';box(shade,0,0,112,96,neutral?keyline:inkOutside);shade.globalCompositeOperation='source-over'
 ink.clearRect(0,0,112,96)
 for(let [u,v] of (neutral?cardinal:outer))ink.drawImage(shade.canvas,u,v)
 ink.drawImage(c.canvas,0,0)
 if(!plain&&!neutral){
   rim.clearRect(0,0,112,96);rim.drawImage(ink.canvas,0,0)
   rim.globalCompositeOperation='source-in'
   box(rim,0,0,112,96,'#ccb6e2')
   rim.globalCompositeOperation='source-over'
   ink.globalCompositeOperation='destination-over'
   for(let [x,y] of [[0,-1],[1,0],[-1,0]])ink.drawImage(rim.canvas,x,y)
   ink.globalCompositeOperation='source-over'
 }
 return ink.canvas
}
function drawFigure(dest,p,x,ground,mirror){
 const k=dest.canvas.width/160
 const rig=joints(p),image=sprite(p,k,rig)
 dest.save();dest.translate(R(k*(x+(mirror?-1:1)*p.x)),R(k*(ground+p.y)))
 if(mirror)dest.scale(-1,1)
 dest.globalAlpha=p.opacity;dest.imageSmoothingEnabled=false
 dest.drawImage(image,-56*k,-76*k,112*k,96*k)
 dest.globalAlpha=1;dest.scale(k,k)
 for(let e of p.fx){
   // Objects in the hands inherit the pose. Free particles retain their own paths.
   const [kind,x,y,size]=e,[near,far]=rig.hands
   if(kind==='phone'||kind==='radio'||kind==='rain')effects(dest,p,kind,near[0]+1,near[1]-1,size)
   else if(kind==='guitar')effects(dest,p,kind,far[0]-13,far[1]+7,size)
   else if(kind==='fire')effects(dest,p,kind,far[0]+2,far[1]-3,size)
   else if(kind==='star')effects(dest,p,kind,far[0],far[1]+y+30,size)
   else effects(dest,p,...e)
 }
 dest.restore()
}
// Symmetric sampling keeps impacts on time and damps frame-to-frame changes.
// Only positions and angles are interpolated. Colours and pixel art never blend.
const tracked=['recoil','advance','seat','kneel','plant','gait','x','y','sit','lie','lean','nod','bob','rot','press','breath','wrist','tuck','sigh','drop','grip','slide','drift','melt','roll','snooze','stretch','onKnee','catch','curl','rub']
function soften(p,v,clock,sample,seconds){
 if(p.lie>.999&&p.m!==6)return
 let radius=p.m===30||p.m===12||p.m===13||p.m===27?.041:p.m===4||p.m===5||p.m===3?.078:.052
 let inputs=[-1,-.5,.5,1].map(t=>sample(cl(v+t*radius/seconds),clock+t*radius))
 let smooth=(val,a,b,c,d)=>(6*val+(a??val)+4*(b??val)+4*(c??val)+(d??val))/16
 for(let key of tracked)if(Number.isFinite(p[key]))p[key]=smooth(p[key],...inputs.map(it=>it[key]))
 for(let group of ['legs','hands'])for(let i=0;i<2;i++)for(let j=0;j<2;j++){
 p[group][i][j]=smooth(p[group][i][j],...inputs.map(it=>it[group][i][j]))}
}
const now=()=>performance.now()/1000,bound=(v,a,b)=>max(a,min(v,b))
const responses={44:44,45:45,36:36,14:15,34:34,21:41,43:23,12:20}
function setMove(a,m,age=0){
 a.m=m;a.start=now()-age;a.fall=null;a.trip=null;a.next=null
 if(m!==4)a.reverse=null
}
function easeInto(a,p,t,kind){
 let old=a.last
 if(old&&old.id===p.id&&kind!==a.kind){
  a.transition=kind==='fall'?null:{old,start:t,duration:kind==='hold'?.135:.16+.43*abs(p.lie-old.lie)+.15*abs(p.sit-old.sit)}
 }
 a.kind=kind
 if(a.transition){
  let {old,start,duration}=a.transition,f=ease((t-start)/duration)
  if(f>=1||p.id!==old.id)a.transition=null
  else{
   p={...p,transit:true}
   for(let key of [...tracked,'close','look','blush','opacity']){
    let before=old[key]||0,after=p[key]||0
    if(key==='rot'&&abs(before-after)>PI)before-=Math.sign(before-after)*TAU
    p[key]=lerp(before,after,f)
   }
   for(let key of ['hands','legs'])p[key]=p[key].map((v,i)=>mix(old[key][i],v,f))
   if(f<.45){p.eye=old.eye;p.lip=old.lip;p.fx=[]}
  }
 }
 a.last=p
 return p
}
function sleeping(a){return a.m===4||a.m===5||a.m===-2}
function progress(a,t){
 let age=t-a.start
 if(a.reverse!=null&&a.m===4)return age>=a.reverse*2?setMove(a,0):null
 if(a.m===0&&a.delay&&age>=a.delay&&!a.trip)setMove(a,-2)
 else if(a.m===-2&&age>=4.5)setMove(a,4)
 else if(a.m===4&&age>=35)setMove(a,6)
 else if(a.m>0&&a.m!==4&&age>=(durations[a.m]||4))setMove(a,0)
 else if(a.fall&&age>a.fall.duration+(a.fall.hard?3.35:.78))setMove(a,0,a.fall.since!=null?t-a.fall.since:0)
}
function frameFor(a,m,s,t,paired=false){
 let duration=durations[m]||4
 let sample=(v,clock)=>detail(animate(pose(a.id,m,v,paired),clock,m===4,''),'')
 let v=cl(s/duration),p=sample(v,t)
 if(m!==0)soften(p,v,t,sample,duration)
 if((m===4||m===5)&&p.lie>.94){p.s=t;p.fx.push(['z',-16,-24])}
 return p
}
function hanging(a,t){
 let p=frameFor(a,30,.89,t);p.y=0;p.eye='shock';p.lip='o';p.close=0
 p.lean=.09*sin(t*5);p.legs[0][1]=-2-2*sin(t*7);p.legs[1][1]=-2+2*sin(t*7)
 return p
}
function flight(a,b,age){
 const {duration,from}=a.fall,f=cl(age/duration)
 const arc=max(0,25-(b.y-from.y)*.38)
 b.x=lerp(from.x,b.x,ease(f));b.y=lerp(from.y,b.y,f*f)-4*arc*f*(1-f)
}
function landing(a,t,age){
 const {duration,hard}=a.fall,d=age-duration,f=cl(age/duration)
 let p=frameFor(a,hard?27:30,hard?.98+max(-.52,d*1.3):1.36+max(-.43,d*1.12),t)
 if(d<0){
  let h=hanging(a,t),w=ease((f-.3)/.7)
  for(let k of tracked)p[k]=lerp(h[k]||0,p[k]||0,w)
  for(let k of ['hands','legs'])p[k]=p[k].map((v,i)=>mix(h[k][i],v,w))
  p.y=0;p.eye='shock';p.lip='o';if(f<.88)p.close=0
 }else if(d<.34&&hard){p.s=d*2;p.fx.push(['dust',1,-1])}
 return p
}
const valid=id=>Number.isInteger(id)&&id>=0&&id<people.length
const isMini=p=>valid(p.s?.mini)
const sample=canvas(320,192)
function preview(c,id,t,rm){
 const w=c.canvas.width,h=c.canvas.height,px=max(1,Math.floor(min(h/54,w/38)))
 const f=rm?0:t%10
 const p=frameFor({id},f<3?36:0,f<3?f:f-3,rm?0:t)
 sample.clearRect(0,0,320,192)
 drawFigure(sample,p,80,76,false)
 c.imageSmoothingEnabled=false
 c.drawImage(sample.canvas,R(w/2)-80*px,h-4-76*px,160*px,96*px)
}
function picker(node,choose){
 people.forEach(d=>{
  const b=document.createElement('button'),c=canvas(32,32)
  b.type='button';b.dataset.miniId=d.id;b.textContent=d.n
  src(c,d,0,0,32,32);b.prepend(c.canvas);node.append(b)
  b.onclick=()=>choose(d)
 })
}
function attach(env){
 const {ensure,save,spot,remember,followLabel,follow,edit,remove,RM,perches,line,esc,kick}=env
 const cast=new Map(),padded=new Set()
 let scene=null,drag=null,mark=null,zone=null,clips=null,floorList=null
 const id=()=>Array.from(crypto.getRandomValues(new Uint8Array(10)),x=>x.toString(16).padStart(2,'0')).join('')
 const session=id(),usable=code=>/^[A-Z0-9]{6}$/.test(code||'')&&!Chat.isLocked(code)&&!Chat.kicked(Chat.uid,code)
 const local=a=>!a.remote
 const opted=(p,code)=>!!code&&(p.sc==='home'?p.groups?.includes(code):p.s.share&&p.code===code)
 const shared=a=>local(a)&&opted(a.pet,room)
 const safeMid=m=>typeof m==='string'&&/^[a-z0-9_-]{1,96}$/i.test(m)?m:''
 const available=(a,b)=>b!==a&&(!a.remote&&!b.remote||a.remote&&shared(b)||b.remote&&shared(a))
 let room='',unbind=null,channel=null,heartbeat=0,seq=0,lastDoc=null,serial=Promise.resolve(),notified=false,generation=0
 const stamp=()=>window.firebase?.firestore?.FieldValue?.serverTimestamp?.()||CFS.FieldValue.serverTimestamp()
 function warn(){
  if(!notified){notified=true;toast('Karakter paylaşımına bağlanılamadı. Karakterin bu cihazda çalışıyor.')}
 }
 /* Yalnızca seçilen grup. Konuşma, hesap bilgisi ve özel adlar sinyalde yer almaz. */
 function publish(pair){
  if(!channel)return
  const ch=channel,t=now(),list=[]
  for(const a of cast.values())if(shared(a))list.push({key:a.pet.id,id:a.id,x:a.loc.fx,mid:safeMid(a.loc.mid),m:a.m,age:t-a.start,h:a.fall?.h,delay:a.delay})
  if(!list.length)return
  const z=JSON.stringify({list,pair,seq:++seq})
  heartbeat=t+35
  serial=serial.then(async()=>{
   if(ch!==channel)return
   const doc=ch.doc(id())
   await doc.set({f:session,to:'~mini',z,at:stamp()})
   if(ch!==channel)return doc.delete()
   const prev=lastDoc;lastDoc=doc
   if(prev)prev.delete().catch(()=>{})
  }).catch(warn)
 }
 function discard(a){
  if(drag?.a===a)endDrag()
  if(a.duo)stopPair(a)
  a.hit.remove();cast.delete(a.key)
 }
 function leave(){
  generation++;room='';channel=null;unbind?.();unbind=null
  lastDoc?.delete().catch(()=>{});lastDoc=null
  for(const a of cast.values())if(a.remote)discard(a)
  received.clear()
 }
 const received=new Map()
 function receive(doc){
  const v=doc.data(),owner=v.f
  if(v.to!=='~mini'||owner===session||!(/^[a-f0-9]{20}$/.test(owner))||typeof v.z!=='string'||v.z.length>3500)return
  const lag=(Date.now()-(v.at?.toMillis?.()||0))/1000
  if(lag>82||lag< -15)return
  let data;try{data=JSON.parse(v.z)}catch{return}
  if((!received.has(owner)&&received.size>150)||!Number.isSafeInteger(data?.seq)||data.seq<=(received.get(owner)||0)||!Array.isArray(data.list)||data.list.length>6)return
  received.set(owner,data.seq)
  const keep=new Set()
  for(const row of data.list){
   if(!row||typeof row.key!=='string'||!/^[a-z0-9]{1,16}$/.test(row.key)||!valid(row.id)||!Number.isFinite(row.x)||!Number.isFinite(row.age)||!Number.isInteger(row.m)||row.m< -2||row.m>63)continue
   const key=owner+':'+row.key
   if(!cast.has(key)&&[...cast.values()].filter(x=>x.remote).length>=6)continue
   const a=cast.get(key)||make({id:row.key,n:people[row.id].n,s:{mini:row.id},sc:'chat'},owner)
   a.id=row.id;a.pet.n=people[row.id].n;a.loc.fx=cl(row.x);a.loc.mid=safeMid(row.mid)
   a.doc=doc.id;a.expires=now()+82-max(0,lag);a.delay=[0,15,30,60,180].includes(row.delay)?row.delay:60
   const age=bound(row.age+lag,0,600)
   setMove(a,row.m===-1?0:row.m,age)
   if(row.m===-1&&Number.isFinite(row.h)&&age<4)fall(a,bound(row.h,0,150),null,age)
   keep.add(key)
  }
  for(const a of cast.values())if(a.remote===owner&&!keep.has(a.key))discard(a)
  const ev=data.pair
  if(ev&&lag<3&&keep.has(ev.from)&&Number.isInteger(ev.m)&&responses[ev.m]&&typeof ev.to==='string'){
   const a=cast.get(ev.from),b=cast.get(ev.to)
   if(b&&b!==a&&(b.remote||shared(b))&&!b.duo&&drag?.a!==b)pair(a,b,ev.m,max(0,lag),true)
  }
 }
 function connect(code){
  leave();if(!code)return
  room=code;notified=false;const start=generation
  Chat.db().then(db=>{
   if(code!==room||generation!==start)return
   const ch=channel=db.collection('toplanti').doc(code).collection('sig')
   unbind=ch.orderBy('at','desc').limit(60).onSnapshot(snap=>{
    if(channel!==ch)return
    for(const c of snap.docChanges()){
     if(c.type!=='removed')receive(c.doc)
     else{
      const v=c.doc.data()
      if(v?.to==='~mini'&&v.f!==session){
       for(const a of cast.values())if(a.remote===v.f&&a.doc===c.doc.id)discard(a)
      }
     }
    }
   },warn)
   publish()
  }).catch(warn)
 }
 function make(pet,remote=''){
  const cv=canvas(320,192),hit=document.createElement('button')
  const key=(remote||session)+':'+pet.id
  const a={pet,loc:remote?pet:spot(pet,scene),key,id:pet.s.mini,hit,cv,remote,delay:pet.s.delay??60,lastDraw:0,recent:[],round:0,slot:cast.size}
  setMove(a,0);cast.set(key,a)
  hit.type='button';hit.className='mk mk-mini';hit.dataset.nopress='';hit.dataset.mini=key
  cv.canvas.className='mk-c px';hit.append(cv.canvas);ensure().append(hit)
  if(remote)hit.classList.add('mk-guest')
  hit.onpointerdown=e=>startDrag(a,e)
  hit.oncontextmenu=e=>{e.preventDefault();e.stopPropagation();menu(a)}
  hit.onkeydown=e=>{
   if(e.key==='ContextMenu'||(e.shiftKey&&e.key==='F10')){e.preventDefault();menu(a)}
  }
  hit.onclick=e=>{if(remote||!e.detail)tap(a)}
  return a
 }
 function tap(a){
  if(a.remote)return menu(a)
  if(sleeping(a))play(a,a.m===-2?0:6)
  else play(a,14)
 }
 function play(a,m){
  if(a.duo)stopPair(a)
  if(m===6&&a.m===4&&now()-a.start<4.9)a.reverse=now()-a.start
  else {a.reverse=null;setMove(a,m)}
  if(shared(a))publish()
 }
 function stopPair(a){
  const d=a.duo
  if(!d)return
  for(const b of [d.a,d.b]){b.duo=null;setMove(b,0)}
 }
 function pair(a,b,m,age=0,fromNet=false){
  stopPair(a);stopPair(b)
  const d={a,b,m,left:a.key<b.key?a:b,start:now()-age,d:durations[m]||4}
  for(const actor of [a,b]){
   if(actor.fall)setMove(actor,0)
   actor.trip=null;actor.duo=d
  }
  if(!fromNet&&shared(a)&&(b.remote||shared(b)))publish({from:a.key,to:b.key,m})
 }
 function together(a,b,t){
  const d=a.duo,u=t-d.start-.68,rev=d.left!==a
  const approach=ease((u+.68)/.68)-ease((u-d.d)/.68)
  const mid=(zone.x0+zone.x1)/2
  const x=mid+(rev?1:-1)*([44,45].includes(d.m)?29:35)*2
  let p
  if(u<0||u>d.d){
   const w=cl(u<0?(u+.68)/.68:(u-d.d)/.68)
   p=frameFor(a,24,w*durations[24],t)
   b.mirror=u<0?b.x>x:b.x<x
  }else{
   const delay=a!==d.a&&![44,45,34].includes(d.m)?.13:0,act=a===d.a?d.m:responses[d.m]
   p=frameFor(a,act,cl((u/d.d-delay)/(1-delay))*(durations[act]||4),t,true)
   b.mirror=rev
   if(!rev&&d.m===45&&u>.93&&u<1.33)p.fx.push(['shine',17,-32])
   if(!rev&&d.m===44&&u>1.55&&u<3.9)p.fx.push(['heart',10,-51-3*sin(u*4)])
  }
  b.x=lerp(b.x,x,approach);b.y=lerp(b.y,zone.y,approach)-sin(PI*approach)*12;b.on=false
  return p
 }
 function anchor(a){
  const m=safeMid(a.loc.mid)
  if(!m||!clips||a.loc.atRoom&&a.loc.atRoom!==scene.code)return null
  if(a.link?.id===m&&clips.contains(a.link.el))return a.link.el
  const el=clips.querySelector('.ch-m[data-id="'+m+'"] .ch-b')
  a.link=el?{el,id:m}:null
  return el
 }
 function base(a){
  const msg=anchor(a),on=!!msg
  const r=msg?.getBoundingClientRect(),edge=scene.sc==='home'&&a.loc.pk?edges.find(e=>e.k===a.loc.pk)||zone:zone
  let x=on?r.left+r.width/2:edge.x0+(edge.x1-edge.x0)*cl(a.loc.fx??.5)
  if(!on&&a.roam!=null)x=a.roam
  if(!on&&a.remote){
   const taken=[...cast.values()].filter(o=>o!==a&&!o.loc.mid&&(local(o)||o.key<a.key)).map(o=>o.pos?.x??(edge.x0+(edge.x1-edge.x0)*o.loc.fx))
   if(taken.some(v=>abs(x-v)<69)){
    for(let f of [.21,.79,.5,.35,.65,.1,.9]){
     const v=edge.x0+(edge.x1-edge.x0)*f
     if(taken.every(u=>abs(v-u)>=69)){x=v;break}
    }
   }
  }
  return {edge,x:bound(x,edge.x0+50,edge.x1-50),y:on?r.top-1:edge.y,k:2,on,mirror:x>(zone.x0+zone.x1)/2}
 }
 function fall(a,h,from,age=0){
  const b=base(a)
  setMove(a,-1,age)
  a.fall={h,from:from||{x:b.x,y:b.y-h*2},duration:bound(Math.sqrt(2*h/490),.24,.8),hard:h>22&&!b.on}
 }
 /* Konumu değiştirmek için piksel çizimi ya da yerleşim ölçümü gerekmez. */
 function place(a,x,y){
  x=R(x);y=R(y)
  a.hit.style.transform='translate3d('+(x+a.ox)+'px,'+(y+a.oy)+'px,0)'
  a.pos={x,y}
 }
 /* Kendiliğinden yapılan hareketler yerel ve geçici. Mesajları kaydırmaz,
    kayıtlı yeri değiştirmez. Yalnız rota seçilirken balonların kenarlarını oku. */
 const pick=list=>list[Math.floor(Math.random()*list.length)]
 function stepsUp(b){
  if(!clips||clips.clientHeight<265)return []
  const r=clips.getBoundingClientRect(),top=r.top+104
  const rows=[],boxes=[]
  for(const el of clips.querySelectorAll('.ch-m[data-id] .ch-b')){
   const rect=el.getBoundingClientRect()
   if(rect.bottom>r.top&&rect.top<r.bottom)boxes.push(rect)
  }
  // Üstteki mesajın metninden uzak, ayağın basabileceği köşeyi seç.
  function cost(x,y){
   let score=abs(x-b.x)*.12
   for(const o of boxes)if(o.top<y&&o.bottom>y-91){
    score+=max(0,min(x+29,o.right)-max(x-29,o.left))
   }
   return score
  }
  for(const rect of boxes){
   if(rect.width<36||rect.top<top||rect.top>b.y-58)continue
   const left=max(zone.x0+42,rect.left+17),right=min(zone.x1-42,rect.right-17)
   const y=rect.top-1
   rows.push({x:cost(left,y)<cost(right,y)?left:right,y})
  }
  if(!rows.length)return []
  rows.sort((l,r)=>r.y-l.y)
  // Aynı taraftaki balonları izle. Büyük boşlukta kenara tutun.
  const side=rows.reduce((l,r)=>abs(l.x-b.x)<abs(r.x-b.x)?l:r)
  const path=[]
  let x=side.x,y=b.y
  const gap=max(89,(y-top)/6)
  for(const row of rows){
   if(abs(row.x-x)>155||y-row.y<gap*.7)continue
   while(y-row.y>gap*1.65){y-=gap;path.push({x,y,rail:true})}
   x=row.x;y=row.y;path.push(row)
  }
  while(y-top>gap*1.5){y-=gap;path.push({x,y,rail:true})}
  if(y-top>54){
   const end=[x,x-70,x+70,x-140,x+140].map(v=>bound(v,zone.x0+42,zone.x1-42)).sort((a,b)=>cost(a,top)-cost(b,top))[0]
   path.push({x:end,y:top,rail:true})
  }
  return path
 }
 function plan(a,b,t){
  const pinned=b.on||a.loc.mid,span=b.edge.x1-b.edge.x0,free=!a.remote&&!pinned&&span>165
  const climb=free&&clips&&!a.climbed&&![...cast.values()].some(o=>o.trip?.high)
  const path=climb?stepsUp(b):[]
  const list=[]
  let x=b.x,y=b.y,mirror=b.mirror
  function add(m,d,to=x,h=y,kind='',rail=false){
   if(abs(to-x)>8)mirror=to<x
   list.push({m,d,x,y,to,h,mirror,kind,rail})
   x=to;y=h
  }
  const act=m=>add(m,durations[m]||4)
  function go(to,run){
   const distance=abs(to-x)
   if(distance<17)return
   const count=max(2,2*R(distance/(run?46:32)))
   add(run?25:24,count*(run?.119:.19),to,y,'walk')
   list[list.length-1].count=count
  }
  if(path.length>=2){
   a.climbed=true
   go(path[0].x,true)
   add(1,.66,x,y,'look')
   for(const ledge of path){
    add(30,.72+Math.hypot(x-ledge.x,y-ledge.y)/470,ledge.x,ledge.y,'up',ledge.rail)
   }
   add(12,1.12,x,y,'slip')
  }else{
   const choices=['mood','special','rest','play',...(free?['walk','run','jump']:[])]
   const mode=pick(choices.filter(k=>!a.recent.includes(k)))
   a.recent=[mode,...a.recent].slice(0,2)
   const dir=x<(b.edge.x0+b.edge.x1)/2?1:-1
   const to=bound(x+dir*min(span*.45,94+Math.random()*165),b.edge.x0+50,b.edge.x1-50)
   if(mode==='walk'){go(to,false);act(pick([1,10,11,33,36]))}
   if(mode==='run'){go(to,true);act(pick([26,28,29,35]))}
   if(mode==='jump'){add(pick([30,31]),1.65,to,y,'jump');act(pick([7,22,37]))}
   if(mode==='special'){act(48+a.id);act(pick([15,22,35]))}
   if(mode==='rest'){act(pick([2,3,10]));act(pick([7,8,11]))}
   if(mode==='mood'){
    const [first,then]=pick([[11,20],[8,15],[12,16],[18,10],[23,14],[1,39]])
    act(first);act(then)
   }
   if(mode==='play')act(pick([14,21,34,36,41,46,50,51,54,57]))
   if(++a.round%4===0)a.climbed=false
  }
  const high=path.length>=2
  a.trip={list,start:t,high,ground:b.y,width:span,scroll:clips?.scrollTop}
 }
 function think(a,b,t,rm){
  if(rm||a.m!==0||a.duo){a.trip=null;return}
  if(!a.trip){
   if(a.delay&&a.delay-(t-a.start)<6)return
   if(a.next==null)a.next=t+2.1+Math.random()*1.5+a.slot*.85
   if(t<a.next||drag||a.pause>t||document.querySelector('.mk-bg,.mk-m'))return
   plan(a,b,t)
  }
  const q=a.trip
  const moved=abs(q.ground-b.y)>4||abs(q.width-b.edge.x1+b.edge.x0)>4
  const scrolled=q.high&&abs(q.scroll-clips?.scrollTop)>3
  if(!moved&&!scrolled){
   while(q.list.length&&t-q.start>=q.list[0].d){
    const step=q.list.shift()
    q.start+=step.d
    if(step.kind==='walk'||step.kind==='jump')a.roam=step.to
   }
   if(q.list.length)return
  }
  a.next=t+1.6+Math.random()*2.4
  a.trip=null
  if(q.high&&a.pos&&a.pos.y<b.y-24){
   const since=a.start
   a.roam=b.x=bound(a.pos.x,zone.x0+50,zone.x1-50)
   fall(a,(b.y-a.pos.y)/2,a.pos)
   a.fall.since=since
  }else if(a.roam!=null&&!b.on)b.x=bound(a.roam,b.edge.x0+50,b.edge.x1-50)
 }
 // 'walk' hızı, basan ayağın yerle teması ve gövde aynı adımdan hesaplanır.
 function travel(q,b,t){
  const z=q.list[0],u=cl((t-q.start)/z.d)
  let v=0,y=z.y
  if(z.kind==='walk')v=u
  if(z.kind==='jump')v=ease((u-.19)/(z.m===31?.58:.40))
  if(z.kind==='up'){
   const launch=cl((u-.12)/.41),pull=ease((u-.54)/.35)
   const reach=min(65,(z.y-z.h)*.83)
   v=ease((u-.1)/.54)
   y=lerp(z.y,z.h+reach,launch*(2-launch))-reach*pull-12*sin(PI*launch)+3*sin(PI*pull*2)
  }
  b.x=lerp(z.x,z.to,v);b.y=y;b.mirror=z.mirror
  return u
 }
 function acting(a,b,t){
  const q=a.trip,z=q.list[0],u=travel(q,b,t)
  const p=frameFor(a,z.m,(durations[z.m]||4)*u,t)
  if(z.kind==='walk'){
   const step=u*z.count,stride=abs(z.to-z.x)/z.count/2
   const run=z.m===25,k=sin(PI*step),power=ease(step/.5)*ease((z.count-step)/.5)
   p.gait=power;p.x=0;p.bob=-abs(k)*(run?1.9:1);p.lean=power*(run?.25:.08);p.look=1
   const legs=[],rot=[]
   for(let i=0;i<2;i++){
    const f=(step+i)%2,lift=f<1?sin(PI*f):0
    const dx=stride*(f<1?ease(f)*2-f-.5:1.5-f)
    legs.push([(i?4:-4)+power*dx,-3-lift*(run?6:4)])
    rot.push(lift*(f-.55)*.8)
    const swing=cos(PI*(step+i))*power
    p.hands[i]=[(i?8:-8)+swing*(run?7:4),-12-(run?5:2)*abs(swing)]
   }
   p.stride={hip:0,legs,rot}
  }
  if(z.kind==='up'){
   const grip=ease((u-.11)/.25)-ease((u-.64)/.2),pull=ease((u-.53)/.28)
   const knee=sin(PI*cl((u-.37)/.55))
   p.x=0;p.y=0;p.sit=.38*(sin(PI*cl(u/.16))+sin(PI*cl((u-.82)/.18)))
   p.lean=.19*knee;p.nod=-.24*grip+.21*knee;p.close=0;p.look=1
   p.hands=[[-9-4*grip,-12-grip*(20-16*pull)],[9+4*grip,-12-grip*(23-21*pull)]]
   p.legs=[[-5,-3*grip],[5+5*knee,-8*knee]]
   if(z.rail){
    const beat=sin(TAU*u)
    p.hands[0][1]+=beat*6*grip;p.hands[1][1]-=beat*6*grip
    p.legs[0][1]-=max(0,beat)*4*grip
   }
   p.air=u>.12&&u<.87
  }
  if(z.kind==='jump')p.air=u>.19&&u<(z.m===31?.77:.6)
  if(z.kind==='look'){p.nod=-.3*sin(PI*u);p.look=1}
  if(z.kind==='slip'){
   p.x=sin(44*u)*u;p.y=0;p.lean=.28*sin(PI*u);p.nod=.24-u*.35
   p.eye='shock';p.lip='o';p.close=0;p.hands=[[-14,-16-16*u],[14,-16-15*u]]
  }
  return p
 }
 function draw(a,t,rm){
  // Parmağın altındaki karakter, basılı tutma süresinde kaçmasın.
  if(drag?.a===a&&!drag.moved&&(a.trip||a.fall))return
  const held=drag?.a===a&&drag.moved
  const b=held?{x:drag.x,y:drag.y,mirror:drag.mirror,on:false}:base(a)
  if(a.duo&&t-a.duo.start>a.duo.d+1.36)stopPair(a)
  if(!held&&!a.duo){progress(a,t);think(a,b,t,rm)}
  const age=max(0,t-a.start)
  if(a.fall&&!held&&!a.duo)flight(a,b,age)
  let p
  if(held)p=hanging(a,t)
  else if(a.duo)p=together(a,b,t)
  else if(a.fall)p=landing(a,t,age)
  else if(a.trip)p=acting(a,b,t)
  else{
   let m=a.m===-2?2:a.m,s=m===0?age%8:m===4?(a.reverse!=null?max(0,2*a.reverse-age):min(age,16)):age
   p=frameFor(a,m,s,t)
  }
  if(rm){p=frameFor(a,a.m===4?4:0,a.m===4?10:0,0);p.fx=[]}
  else p=easeInto(a,p,t,held?'hold':a.duo?'duet':a.fall?'fall':p.m)
  const {hit,cv}=a,dir=b.mirror?-1:1,x=R(b.x),y=R(b.y)
  const w=R((32+26*p.lie)*2),h=R((50-9*p.sit-18*p.lie)*2)
  const left=x+R(dir*(p.x-5*p.lie)*2-w/2),top=y+R(p.y*2)-h
  const r=b.on&&clips&&!a.fall?clips.getBoundingClientRect():null
  hit.hidden=!!(r&&(top>=r.bottom||y<r.top))
  if(hit.hidden)return
  hit.style.clipPath=r?'inset('+max(-60,r.top-top)+'px -110px '+max(-32,top+h-r.bottom)+'px -110px)':''
  a.ox=left-x;a.oy=top-y;a.mirror=b.mirror;place(a,x,y)
  hit.style.width=w+'px';hit.style.height=h+'px'
  cv.canvas.style.left=x-left-160+'px';cv.canvas.style.top=y-top-152+'px'
  cv.clearRect(0,0,320,192)
  if(!a.fall&&!held&&!p.air){cv.fillStyle='#15102b4d';cv.beginPath();cv.ellipse(160,152,22+20*p.lie,3,0,0,TAU);cv.fill()}
  drawFigure(cv,p,80,76,b.mirror)
  const step=a.trip?.list[0]
  const activity=!a.duo&&a.reverse!=null?'Uyan':step?.kind==='up'?'Tırmanıyor':step?.kind==='slip'?'Dengesi bozuldu':actions[p.m]
  const label=a.pet.n+(a.remote?' · Arkadaşının karakteri':'')+' · '+(held?'Taşınıyor':a.fall?(age<a.fall.duration?'Düşüyor':'Toparlanıyor'):activity)
  if(hit.dataset.tip!==label){hit.dataset.tip=label;hit.setAttribute('aria-label',label)}
  a.lastDraw=t
 }
 function startDrag(a,e){
  if(e.button!==0||drag||!a.pos)return
  if(a.remote)return
  e.preventDefault()
  drag={a,mirror:a.mirror,pointer:e.pointerId,ox:e.clientX,oy:e.clientY,dx:a.pos.x-e.clientX,dy:a.pos.y-e.clientY}
  a.hit.setPointerCapture(e.pointerId)
  drag.timer=setTimeout(()=>{if(drag&&!drag.moved){drag.held=true;menu(a)}},520)
 }
 function endDrag(){
  if(!drag)return
  clearTimeout(drag.timer);drag.a.hit.classList.remove('drag')
  drag=null;mark?.classList.remove('mk-aim');mark=null
 }
 function goal(a,x,y){
  for(const b of cast.values()){
   if(!available(a,b)||b.hit.hidden)continue
   const r=b.hit.getBoundingClientRect()
   if(x>=r.left-8&&x<=r.right+8&&y>=r.top-6&&y<=r.bottom+6)return b.hit
  }
  if(!clips)return null
  const box=clips.getBoundingClientRect()
  if(y<box.top||y>box.bottom)return null
  for(const e of document.elementsFromPoint(x,y)){
   const msg=e.closest('.ch-b')
   if(msg&&clips.contains(msg)&&msg.closest('.ch-m[data-id]'))return msg
  }
  return null
 }
 function track(d,e){
  d.cx=e.clientX;d.cy=e.clientY
  d.x=bound(d.cx+d.dx,24,innerWidth-24);d.y=bound(d.cy+d.dy,60,innerHeight)
  place(d.a,d.x,d.y)
 }
 function highlight(){
  const d=drag
  if(!d?.moved||!d.changed)return
  d.changed=false
  const next=goal(d.a,d.cx,d.cy)
  if(mark!==next){mark?.classList.remove('mk-aim');mark=next;mark?.classList.add('mk-aim')}
 }
 document.addEventListener('pointermove',e=>{
  const d=drag
  if(!d||d.held||e.pointerId!==d.pointer)return
  if(!d.moved&&Math.hypot(e.clientX-d.ox,e.clientY-d.oy)<5)return
  if(!d.moved){
   d.moved=true;clearTimeout(d.timer);stopPair(d.a);d.a.trip=null
   d.a.hit.classList.add('drag');d.a.hit.style.clipPath=''
  }
  d.changed=true;track(d,e)
 },{passive:true})
 function up(e){
  const d=drag
  if(!d||d.pointer!==e.pointerId)return
  if(d.moved&&e.type==='pointerup')track(d,e)
  endDrag();lastTime=-1
  if(d.held||e.type==='pointercancel')return
  const a=d.a,p=a.loc
  if(!d.moved)return tap(a)
  a.roam=null
  const el=goal(a,e.clientX,e.clientY),other=cast.get(el?.dataset.mini)
  if(other){pair(a,other,44);return}
  const mid=safeMid(el?.closest('.ch-m')?.dataset.id)
  p.mid=mid;p.atRoom=mid?scene.code:''
  const edge=edges.filter(o=>d.x>=o.x0&&d.x<=o.x1&&o.y>=d.y-18).sort((a,b)=>a.y-b.y)[0]||zone
  p.pk=edge.k;p.fx=cl((d.x-edge.x0)/max(1,edge.x1-edge.x0))
  remember(a.pet,p);pad(mid)
  const b=base(a),h=bound((b.y-d.y)/2,0,150)
  if(RM())setMove(a,0)
  else fall(a,h,{x:d.x,y:min(b.y-6,d.y)})
  save();if(shared(a))publish()
 }
 document.addEventListener('pointerup',up)
 document.addEventListener('pointercancel',up)
 function pad(focus){
  const used=new Set()
  const floor=clips&&[...cast.values()].some(a=>!anchor(a)||a.duo)?clips:null
  const stick=clips&&clips.scrollHeight-clips.clientHeight-clips.scrollTop<48
  let changed=floorList!==floor
  if(changed){floorList?.classList.remove('mk-floor');floorList=floor;floorList?.classList.add('mk-floor')}
  for(const a of cast.values()){
   const msg=anchor(a),row=msg?.closest('.ch-m')
   if(row){
    used.add(row)
    if(!padded.has(row)){row.classList.add('mk-roost');padded.add(row);changed=true}
    if(focus&&row.dataset.id===focus){
     const y=msg.getBoundingClientRect().top,r=clips.getBoundingClientRect()
     if(y>r.bottom-36||y<r.top+103)clips.scrollTop+=y-r.top-max(108,r.height*.6)
    }
   }
  }
  for(const el of padded)if(!used.has(el)){el.classList.remove('mk-roost');padded.delete(el);changed=true}
  if(changed&&stick&&!focus)clips.scrollTop=clips.scrollHeight
 }
 function sheet(title,buttons,anchor){
  const html=buttons.map(([label,,k])=>'<button type="button" role="menuitem" data-mkm="'+(k||'act')+'">'+esc(label)+'</button>').join('')
  const pop=Chat.pop('<div class="ch-qa ch-qa1 ch-mm mk-m mk-options" role="menu"><div class="mk-mh"><b>'+esc(title)+'</b></div>'+html+'</div>',anchor,'ch-qr',true)
  const root=pop.querySelector('.mk-options')||pop
  root.querySelectorAll('button').forEach((b,i)=>{b.onclick=()=>{Chat.closePop();buttons[i][1]()}})
 }
 function menu(a){
  a.pause=now()+4
  const p=a.pet,other=[...cast.values()].filter(b=>available(a,b))
  const duo=b=>sheet(b.pet.n+' ile', [44,45,36,14,34,21,43,12].map(m=>[actions[m],()=>a.remote?pair(b,a,m):pair(a,b,m)]),a.hit)
  const choose=()=>other.length===1?duo(other[0]):sheet('Bir karakter seç',other.map(b=>[b.pet.n,()=>duo(b)]),a.hit)
  if(a.remote){if(other.length)choose();return}
  const buttons=[]
  if(other.length)buttons.push(['Birlikte hareket et',choose,'pair'])
  buttons.push(['Hareketler',()=>sheet('Hareketler',Object.entries(groups).map(([title,list])=>[title,()=>sheet(title,list.map(txt=>{
   const m=actions.indexOf(txt)
   return [txt,()=>{
    if(m===44||m===45){
     if(!other.length){toast('Yanına bir karakter daha ekle veya grupta paylaş.');return}
     if(other.length===1)pair(a,other[0],m)
     else sheet('Bir karakter seç',other.map(b=>[b.pet.n,()=>pair(a,b,m)]),a.hit)
    }else play(a,m)
   }]
  }),a.hit)]),a.hit),'moves'])
  if(a.loc.mid&&scene.sc==='chat')buttons.push(['Yazma çubuğuna dön',()=>{a.loc.mid=a.loc.atRoom='';save();play(a,30)},'back'])
  if(p.sc==='home')buttons.push([followLabel(p),()=>follow(p),'follow'])
  if(scene.sc==='chat'){
   const code=scene.code
   if(usable(code)&&p.code!=='*')buttons.push([opted(p,code)?'Paylaşımı kapat':'Bu grupta paylaş',()=>{
    const on=!opted(p,code)
    if(p.sc==='home')p.groups=on?[...(p.groups||[]),code]:p.groups.filter(c=>c!==code)
    else p.s.share=on
    save();kick();toast(on?'Grupta paylaşım açık. Diğer kişi de bir Çatı Katı karakteri paylaşmalı.':'Paylaşım kapandı.')
   },'share'])
   if(p.sc==='chat'&&!p.s.share)buttons.push([p.code==='*'?'Sadece bu sohbette dursun':'Bütün sohbetlerde dursun',()=>{p.code=p.code==='*'?code:'*';save()},'all'])
  }
  buttons.push(['Düzenle',()=>edit(p),'edit'],['Kaldır',()=>sheet('Karakter kaldırılsın mı?',[
   ['Evet, kaldır',()=>{remove(p);discard(a);kick()},'del'],['Vazgeç',()=>{}]],a.hit),'del'])
  sheet(p.n+' · '+(sleeping(a)?'Uyuyor':actions[a.m]||'Havada'),buttons,a.hit)
 }
 let edges=[],lastTime=0,versions=''
 function loop(list,s,t,rm){
  const current=list.filter(isMini)
  if(!current.length&&!cast.size&&!room&&!padded.size&&!floorList)return false
  /* Sürüklenen katman her girdide taşınır. Çizim, hedef tarama ve diğer
     karakterlerin animasyonları işaretçinin hızından bağımsızdır. */
  const interval=drag?.moved ? .03 : rm ? .18 : .029
  if(current.length&&t-lastTime<interval){
   if(!rm)for(const a of cast.values()){
    if((a.fall||a.trip)&&!a.duo&&a!==drag?.a&&a.pos&&zone&&s?.code===scene?.code&&s?.sc===scene?.sc){
     const b={}
     if(a.fall){Object.assign(b,base(a));flight(a,b,max(0,t-a.start))}
     else travel(a.trip,b,t)
     place(a,b.x,b.y)
    }
   }
   return true
  }
  const changed=s?.sc!==scene?.sc||s?.code!==scene?.code
  if(changed)endDrag()
  lastTime=t;scene=s;clips=s?.sc==='chat'?document.querySelector('.ch-list'):null
  edges=current.length?perches(s.sc).map(pc=>({...line(pc),k:pc.k})).filter(l=>l.ok):[]
  /* Kartın üstünde başa yer yoksa bir alt kenara in. */
  if(s?.sc==='home'&&edges.some(o=>o.y>=110))edges=edges.filter(o=>o.y>=110)
  zone=edges[0]
  for(const a of cast.values())if(local(a)?!current.includes(a.pet):a.expires<t)discard(a)
  const code=current.some(p=>opted(p,s?.code))&&usable(s?.code)?s.code:''
  if(room!==code)connect(code)
  for(const p of current){
   let a=cast.get(session+':'+p.id)
   if(!a)a=make(p)
   else if(changed){
    a.loc=spot(p,s);a.link=null;stopPair(a)
    a.trip=a.roam=a.next=null;a.climbed=false
    if(a.fall)setMove(a,0)
   }
   if(!a.hit.isConnected)ensure().append(a.hit)
   if(a.id!==p.s.mini){a.id=p.s.mini;setMove(a,0)}
   if(a.delay!==p.s.delay&&p.s.delay!=null){a.delay=p.s.delay;setMove(a,0)}
  }
  if(room&&channel){
   const version=current.filter(p=>opted(p,room)).map(p=>[p.id,p.s.mini,p.s.delay]).join('|')
   if(t>=heartbeat||version!==versions){versions=version;publish()}
  }
  pad()
  if(!zone){for(const a of cast.values())a.hit.hidden=true;return !!current.length}
  highlight()
  for(const a of cast.values()){
   if(drag?.moved&&a!==drag.a&&!a.duo&&!a.fall&&a.pos&&!a.loc.mid&&t-a.lastDraw<.06)continue
   draw(a,t,rm)
  }
  return !!current.length
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)leave()})
 addEventListener('pagehide',leave)
 return {loop,sent(){for(const a of cast.values())if(local(a)&&!a.duo&&!sleeping(a)&&!a.trip&&a.m===0)play(a,21)}}
}
return {valid,isMini,preview,picker,attach}
})()
