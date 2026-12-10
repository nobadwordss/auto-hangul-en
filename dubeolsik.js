"use strict";

var Dubeolsik = (() => {
  const initials = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ";
  const vowels = "ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ";
  const finals = " ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ";
  const keys = "abcdefghijklmnopqrstuvwxyzQWERTOP";
  const jamo = "ㅁㅠㅊㅇㄷㄹㅎㅗㅑㅓㅏㅣㅡㅜㅐㅔㅂㄱㄴㅅㅕㅍㅈㅌㅛㅋㅃㅉㄸㄲㅆㅒㅖ";
  const compounds = new Map(Object.entries({
    ㅗㅏ: "ㅘ", ㅗㅐ: "ㅙ", ㅗㅣ: "ㅚ", ㅜㅓ: "ㅝ", ㅜㅔ: "ㅞ", ㅜㅣ: "ㅟ", ㅡㅣ: "ㅢ",
    ㄱㅅ: "ㄳ", ㄴㅈ: "ㄵ", ㄴㅎ: "ㄶ", ㄹㄱ: "ㄺ", ㄹㅁ: "ㄻ", ㄹㅂ: "ㄼ",
    ㄹㅅ: "ㄽ", ㄹㅌ: "ㄾ", ㄹㅍ: "ㄿ", ㄹㅎ: "ㅀ", ㅂㅅ: "ㅄ"
  }));

  // Decode key codes directly. Pair tables also contain compound vowels and finals.
  const symbols = new Map();
  for (const char of new Set(initials + vowels + finals.slice(1))) {
    symbols.set(char, {
      char, id: symbols.size, onset: initials.indexOf(char), vowel: vowels.indexOf(char),
      final: finals.indexOf(char), pairs: [],
    });
  }
  const keyTable = [];
  for (let i = 0; i < keys.length; i++) {
    const symbol = symbols.get(jamo[i]);
    keyTable[keys[i].toUpperCase().charCodeAt(0)] = symbol;
    keyTable[keys[i].charCodeAt(0)] = symbol;
  }
  for (const [pair, combined] of compounds) {
    symbols.get(pair[0]).pairs[symbols.get(pair[1]).id] = symbols.get(combined);
  }
  const empty = { id: -1, onset: -1, vowel: -1, final: -1 };

  function compose(raw) {
    const at = i => i >= raw.length ? empty : keyTable[raw.charCodeAt(i)] || symbols.get(raw[i]) || empty;
    let result = "";
    let i = 0;
    while (i < raw.length) {
      const first = at(i++);
      let next = at(i);
      if (first.onset < 0 || next.vowel < 0) {
        const pair = first.vowel >= 0 && first.pairs[next.id];
        result += pair ? pair.char : first.char || raw[i - 1];
        if (pair) i++;
        continue;
      }
      let vowel = next;
      next = at(++i);
      const pair = vowel.pairs[next.id];
      if (pair) {
        vowel = pair;
        next = at(++i);
      }
      let final = 0;
      if (next.final > 0) {
        const following = at(i + 1);
        if (following.vowel < 0) {
          final = next.final;
          i++;
          const cluster = next.pairs[following.id];
          if (cluster && at(i + 1).vowel < 0) {
            final = cluster.final;
            i++;
          }
        }
      }
      result += String.fromCharCode(0xAC00 + (first.onset * 21 + vowel.vowel) * 28 + final);
    }
    return result;
  }

  const englishWords = new Set((
    "a i an am as at be by do go he hi if in is it me my no of on or so to up us we " +
    "and are build building can claude code codex file for from git good goat hello " +
    "input into like local open read test text the then this type use web with word world you dd mm"
  ).split(" "));
  const koreanWords = new Set((
    "가 각 간 갈 감 강 개 거 건 걸 게 것 고 곳 과 관 광 괜 교 구 국 군 권 그 글 금 기 길 " +
    "나 난 날 남 내 너 네 년 다 단 달 대 더 도 동 두 뒤 드 들 등 때 또 라 로 를 리 " +
    "마 만 말 매 면 몇 명 모 목 못 무 문 뭐 미 및 바 박 반 발 방 배 번 별 병 보 본 봐 부 분 불 비 " +
    "사 산 살 상 새 색 생 서 선 설 성 세 소 손 수 순 술 쉬 스 시 신 실 심 십 써 씨 " +
    "아 안 알 앞 애 야 약 양 어 억 언 얼 업 없 에 여 역 연 열 영 예 오 온 올 와 완 왜 외 요 " +
    "용 우 운 울 원 월 위 유 육 으 은 을 음 의 이 인 일 읽 임 입 있 자 작 잘 잠 장 재 저 적 전 " +
    "절 점 정 제 조 족 존 좀 종 좋 주 준 줄 중 줘 지 직 진 질 집 짜 차 참 창 책 처 첫 청 체 " +
    "초 최 추 축 춤 치 친 카 커 코 큰 키 타 택 터 토 통 투 특 파 판 팔 패 퍼 편 표 풀 품 피 " +
    "하 학 한 할 함 합 항 해 핵 했 행 향 허 현 형 호 혹 혼 홈 홍 화 확 환 활 회 효 후 훈 휴 흐 흑 흔 흘 힘 " +
    "하고 그리고 보안 문제 우회 한글 영어 자동 전환 안녕 입력"
  ).split(" "));

  // Rebuild the following lexical sets with tests/build-disambiguation.js.
  const additionalSyllables = new Set(
    "갑값갓객갠갤갭걔검겁겉겨격견결겸겹경곁계곡곤곧골곰곱공곶괌괸괼굳굴굽굿궁궤귀균귤극근급긴김깃까깐깔깜깡깨깬깰깽꺅꺤꺼꺽껌께껴꼭꼰꼴꽃꽈꽉꽝꽤꽥꾀꾄꾈꾐꾹꾼꿀꿈꿔꿩꿴꿸뀐뀔끈끌끗끙끝끼끽낀낄" +
    "낙납낫낭낮낯낱낸낼냥넉넋넌널넘넷녘녹논놀놈놋농놔뇌뇐뇔누눈눌눠뉜뉠뉴는늘능늪니님닢닭담답닷당닻댁댄댈댐댓덕던덜덤덧덫덴델뎅독돈돌돔돛돼되된될됨둑둔둘둬뒷득든듯따딱딴딸땀땅땐땔땜땡떄떠떡떤떨" +
    "떼뗀뗄뗘똑똥뚜뚝뛰뛴뛸뜬뜰뜸뜻띈띌띠띤띨띵란랄람랑랜램랩량러레렘록롤롬롭롹루룰류링막맛망맥맨맬맴머먹먼멀멋멍메멘멜며멱몫몬몰뫼묘묵물뭍뭔뭘뭣민밀밑밖밤밥밭백밴밸뱀벌범법벗베벤벨벼벽변볏볕복" +
    "볼봄봉봬뵌뵐북붐붓붕뷁빈빌빗빙빚빛빠빡빤빨빵빼빽뺀뺄뺑뺨뻔뻥뼈뼉뼘뽕뿅뿐뿔뿡삐삑삔삘삥삯삵삶삼삽샅샌샐샘석섬섶센셀셈셋셔속솔솜솥쇠쇤쇨쇼숨숯숱숲쉭쉰쉴쉿슛슨슬승식싸싹싼쌀쌈쌍쌩썩썬썰썸쏙쏜" +
    "쏠쏴쐐쐰쐴쑥쑨쑬쒀쓱쓴쓸씐씔씩씬씹악앎암앗앙액앱앵얍얘엉엑엔엘엥염엿옆옛옥옴옷옹옻왈왕왠왼욀욕욱워웜웨웬웹윤윷읍응잎잔잣잰잴잼쟤접젓젖젤져졸좌좍죄죈죌죽줌쥐쥔쥘즉즘즙짐짓징짚짝짠짤짬짱째짼" +
    "쨀쨍쩍쩝쪄쪽쫀쫄쫌쫘쫙쫴쬔쬘쭉쯤쯧찌찍찐찔찜착찬찰챈챌척천철첨첩쳇촉촌총춘출충춰측층칠칡침칩칵칸칼캉캐캔캘캡캬컵컷켄켜켠켤콕콩콱쾅쾌쿡쿵큐크클킥킴킹탁탄탈탐탑탓탕태탭턱턴털텅테톡톤톨톰톱톳" +
    "툭퉁퉤퉷튄튈튼틀틈틘틜티틸팀팁팍뽝팝팥팩팬팰퍽펑펜펫펴펼평폐포폭폰폼푸푹푼풋풍픽핀핑핫햄헉헌헐헤헨헬혀홀홉황홱획횡훅훨휘휙휜휠휭흄흉흙흠흥흰흴히힐힝"
  );
  const ambiguousEnglish = new Set((
    "aah aback abacus abash abashed abduct abductee abductor abeam abeyance abridgment abroad " +
    "absence absent absentee absorb absorbance absorbency absorbent absorber absorptive absurd " +
    "absurdist absurdity abutment abuzz ache achene acid acidic acidify acidity acidosis acme acne " +
    "acorn adamant add addressee adiabatic adieu adj adman admen ado adoptee adorn afield aflame " +
    "agleam ago agog agree ague airbag airbed airbrush airfield airman airmen airship airshow " +
    "airsick airtight airy aisle aitch ajar alack alarm alcove alehouse alewife alfalfa algal " +
    "algebra algebraic alright also altar altitude alto always amalgam amaranth amaranths amatory " +
    "amen amend amendment american amid amigo amity amoral amputee anal anathema anathematize anchor " +
    "anchorite anchorman anchormen anchovy ancient andante androgen android anent aneurysm angel " +
    "angelfish angle angler angleworm angora angostura angry anguish anjel anorak anthem anther anti " +
    "antic anticlerical antidote antigen antiquarian antiquary antique antiquity antiscience " +
    "antisepsis antiseptic antisocial antithesis antithetic antithetical antitrust antiviral " +
    "antivirus antiwar antler antsy anxiety aortic apartheid apartment apathetic apatite aperitif " +
    "apex apogee apostle appointee apricot aptitude aqua aquanaut aquatic aquavit arch archaic " +
    "archaism archangel archery archfiend archrival archway ardor arena argosy argot argue aria arid " +
    "aridity aright arisen ark arm armament armchair arrestee arrival arrogant arrow arthritic " +
    "arthritis article artid artificial artisan artisanal artistic arty asana asap ascot asem " +
    "aseptic ash ashcan ashram ask aslant asleep asocial asp aspen asperity assign assignee assn " +
    "assoc associativity assort assortment astigmatic astigmatism astir atheism atheistic " +
    "atherosclerosis atherosclerotic athletic athleticism atm attendee audience audit auditor " +
    "auditory aught augment augur augury august aural aureus auricle aurora auteur authentic " +
    "authenticity author authorial authority authorize authorship autism autistic auto autocross " +
    "autofocus autoworker aux avalanche avdp avian aviary aviator avid avidity avow avowal awardee " +
    "awl awn axial axis axle axletree ayah ayahs baba babe babel bah baht bairn bait bake bakery " +
    "bald baldric baldy bale baleen balsam ban banal banana band bandit banditry bandsman bandsmen " +
    "bandwidth bandwidths bandy bane bang bangle banshee bantam bantamweight banzai bap baptism " +
    "baptismal baud bay bbak beak beam bean beau beaut beautician beautify beauty bechamel beck " +
    "bedizen bedlam bedpan bee been beep befit befog beforehand befuddle begot behalf beheld bejesus " +
    "belay belch belfry belt bench bend bendy benedictory beneficent beneficial beneficiary benefit " +
    "bent bento benzene berk berm besot bespangle bespeak bevy bewitch bey bgm bootee brick " +
    "brickwork bridal bridle brie brig brigand bright brighten brisk bristle brittle bro broach " +
    "broadband brogan brogue brothel broths brow brown brownfield brush brushwork brusque brutal " +
    "brutish bsb bsi bumblebee bungee burgh buzz cab cabal cabana cairn cake cal calabash calamari " +
    "calcify calf cam came camel cameo can canal canape canary cancan cancel candid candle " +
    "candlewick candor candy cane canebrake cant canticle canto cantor cap capacitor capacity cape " +
    "capt captcha captivity captor carefree caucus caudal caught causal caustic causticity cay ccm " +
    "cco celeb celebrant celebrity celerity celery cement censor censorial census cent centaur " +
    "centenarian centenary centric centrifugal centrism century ceo chador chai chair chairback " +
    "chairman chairmanship chairmen chaise chakra chalet chance chancel chancy chandler change chant " +
    "chanteuse chantey chaos chaotic chap chapati chapeau chapel char charabanc charcoal charisma " +
    "charismatic charity charlady charm charmer chary chasm cheap cheapen check checker cheek cheep " +
    "chem cherish chewy chickadee chimpanzee chip chit chloral chock chopstick choral chorale " +
    "chorizo choroid chortle chorus chosen chowchow chrism christian christmas ciao cigar circle " +
    "circlet circuit circuital circuitry circus cirque cirrhosis cirrhotic cirri cirrus citified " +
    "citizen citizenry citizenship citric citrus citrusy city citywide civic civvies clack clam " +
    "clamor clan clang clangor clansman clansmen clap claque clarify clarity clash clasp clausal " +
    "clause clavichord clavicle clavier clay clayey clean cleaner cleanse clear clematis clemency " +
    "clement clench cleric clerical clerk clerkship clevis clip clit clvi clxi clxiv clxix clxvi " +
    "coach coachwork coal coalfield coauthor coax coaxial cocci coccus coccyx cochair cochlea " +
    "cochlear cock cockatiel cockcrow cocker cockeyed cockfight cockroach cocksucker cocksure coco " +
    "cocoa coddle codependency codependent codfish codify coeditor coequal coexist coffee cogency " +
    "cogent cognac cogwheel coital comm committee conferee consignee coral corbel cordial cordite " +
    "cordovan corgi cork corker corm cormorant corn cornea corneal corner cornerback cornet " +
    "cornfield cornflakes cornrow corp corporal corps corpse corpsman corpsmen corridor corrie " +
    "corrode corrosive cortical cosh cosign cosignatory cosigner cosmetic cosmetician cosmos " +
    "cotangent coulee covalent coven covenant covey cowgirl cowhand cowl cowman cowmen coworker " +
    "cowpat cowrie cowshed cowslip cox cozen cozy crick crisis crisp critic critical criticism " +
    "critique croak crock crockery crocus croft crossbeam crosshair crotch crotchety crow crown " +
    "crucial crucifix cruciform crucify crud cruddy crudity cruel cruelty cruft crufty crush crusty " +
    "crutch crux cry csi csis cso ctn cuddle cupcake curb curbside curdle curia curiae curie curl " +
    "curler curlew curry cursive cursor cursory curtsy curvy cusp cuspid custodial custodian " +
    "custodianship custody cutback cutey cuticle cutie cutler cutlery cutlet cutoff cutthroat " +
    "cuttlefish cutworm cyan cyclamen cycle cygnet cystic cystitis dab dairy dais daisy dale dam " +
    "damask dame damsel dandify dandle dandy dang dangle day days ddp deb debacle debauch debauchee " +
    "debauchery debridement debris debt debtor decree degree deify deign deism deistic deity delay " +
    "delft demagogic demagogue demagoguery demagogy demand demean dementia demerit demesne den " +
    "dengue density dent dental deodorant dependency dependent deportee depth depths designee " +
    "detainee devotee dharma dhcp dhoti diabetic diagnostic diagnostician dial dialer diam " +
    "diamagnetic diamagnetism diamante diaper diarist diary dicey dicier dick dicker dickey diddle " +
    "dido didoes dietitian diffidence diffident diffuse diffusivity diggity digicam digit digital " +
    "digitize dior diorama dipstick dirk dirndl dirtbag dirty disband disbar disco discotheque " +
    "discursive discus disfigurement dish dishtowel dishware disk dismal dismantle dismay dismayed " +
    "dispel dispense disposal disprove dissidence dissident dissuasive distort disturb disturbance " +
    "disturbed disturber ditch dither ditsy ditto ditty divalent divan divide dividend divisive " +
    "divisor divorcee divot divvy dixieland dizzy dnstj docent dock docker docket dockside " +
    "dockworker doctor doctoral doddle dodgy dodo dogfight dogfish doggy doghouse dogie dogleg dogma " +
    "dogmatic dogmatism dogmatist dogsled door dork dorm dormancy dormant dosh dosshouse dossier " +
    "dotty dovish dowdy dowel down downfield downrange downright downside downsize downtown downturn " +
    "dowry dox doxx dozen dozy draftee drift drivel driven drizzle drm drogue drown drowsy drug " +
    "druggie dry drys dslr dual ducal duck duel dueler duffle dungaree durance durian dusk dustman " +
    "dustmen dustpan dusty dutch duty dyadic dyslexia dyslexic dyspepsia dyspeptic ebb echo eclair " +
    "ecu edie edify edit editor editorial educ eek eel egg ego egocentric egocentricity egotism " +
    "egotistic egotistical ehwj eight eighth eighths eightieths eighty either elan eland elapse " +
    "eldritch elegiac elegy elem element elemental elfish elvis elvish emcee emend emerita emeritus " +
    "emery emetic emit emmc employee enamel enameler enamelware enamor enchant enchantment encircle " +
    "encl encode encore encroach encrust ency encyst endive endocarditis endow endowment endue " +
    "endurance endure enema engross enlistee enqueue enrapture enrich enrollee ensign ensnare ensue " +
    "ensure entangle entanglement entente enteral enthuse entice enticement entire entitle " +
    "entitlement entity entree entrust entry entryway envy epee equal equator equatorial erotic " +
    "eroticism escalator escape escapee escapement escrow esp especial esprit ethane ethos etn " +
    "euchre eureka euro euthanasia evacuee evident exhale exhort exigency exigent exit exodus " +
    "exorcism exotic exoticism exp expand expediency expedient expel expend experiential exurb " +
    "exurban eyebrow eyelash eyelet eyelid eyesight eyesore fab fabric facial fagot fair fairy faith " +
    "faiths fake fakery falsie falsify falsity fame fan fanatic fanatical fanaticism fancy fancywork " +
    "fandango fanfic fang farm farmland faro fatback fatherland fatigue fauvism faux favor " +
    "favoritism fawn fay fee feign feisty felt fem female fend feud feudal fey fiance fiancee fiche " +
    "fictive ficus fiddle fiddler fiduciary field fieldsman fieldsmen fieldwork fieldworker fiend " +
    "fiendish fiery fifth fifths fiftieths fifty fight fightback figment figure filigree firebrand " +
    "firebrick firehouse fireman firemen firepit fireproof firm firmament firmware firths fish " +
    "fishcake fisher fisherman fishermen fishery fishlike fishwife fissure fitment fix fixity " +
    "fixture fizz fizzle fizzy flab flack flagman flagmen flair flak flake flame flamenco flameproof " +
    "flan flange flap flash flasher flask flatbed flatbread flatland flatlet flatus flavor flax flay " +
    "fleabag fleapit fleck flee flesh flex flip flit floral flossy fluidity flux foal foam focal " +
    "focus foggy foghorn fogy fomc foray forbear forbid forebear forehand foreign foreigner foreleg " +
    "foreman foremen forename forensic foresee forgive forgiven forgo forgoes forgot fork form " +
    "formal formals format formed former forthright forthwith fortieths fortified fortify fortitude " +
    "fortuity forty fowl fox foxfire foxy franchisee frb free friary fricassee friend frig fright " +
    "frighten frigid frigidity frisk frizz frizzle frizzy fro frock frog frogman frogmen frogspawn " +
    "frosh frosty froth froths frown frowzy frozen fructify frugal fry ftisland ftp fuchsia fuck " +
    "fucked fucker fuddle fuel fugal fuggy fugitive fugue furl furn furor furrier furrow furry " +
    "further furtive fury fusee fussy fustian fusty future futurism futurist futuristic futurity " +
    "fuzz fuzzy fwy gab gaiety gait gal gala galaxy gale galena game gamecock gametic ganache gang " +
    "gangland ganja gantry gap gape garnishee gauche gaucherie gaucho gaudy gauzy gay gcm gdp gee " +
    "geisha gel gelato gelcap geld gem gene generic generosity genesis genetic gent gentian gentle " +
    "gentleman gentlemen gentrify gentry geocentric geog geothermal ghee giant giddy gigabit " +
    "gigantic giggle giggler girdle girl girlfriend giro girth girths giveback given gjwl glacial " +
    "glacier gladiator gladiatorial glam glance gland glans glazier gleam glean gleaner glee glen " +
    "glitch glitzy glossy gnarl gnash gneiss goal goatee godparent goggle goof gooseneck gormandize " +
    "gorp gory gosh goshawk gospel gotcha goths grandee grantee grid griddle gristle grit gritty " +
    "grizzle groan grog groggy grosbeak grotto grotty grovel grow growl grown growth growths grue " +
    "gruel guarantee guarantor guaranty guardian gurgle guri gurney guru gush gussy gusto gusty " +
    "gutsy guttural gutty guvnor guzzle guzzler gyro habanero hair hairband hairbrush haircut hairdo " +
    "hairspray hairy haj hake halal hale half halfback halfwit halt ham hand handbrake handclasp " +
    "handheld handicap handiwork handle handmaid handmaiden handshake handwork handwoven handy hang " +
    "hangdog hangman hangmen hap haptic haughty hauteur hay haycock hayrick height heighten heir " +
    "held hem heme hemstitch hen henpeck hep hepatic hepatitis heuristic hey heyday high hmm " +
    "honeybee honoree hotel hotshot hottie hsj hsk hwy icicle icm icy idb idle iguana inductee inn " +
    "internee interviewee invitee ioctl iris irk isl island isle ism isotherm isp issue ital itch " +
    "item ivory ivy jab jai jal jam jamboree jangle japan jape jay jazz jtbc jtotal jubilee kale " +
    "kana kayak kdi kebab kedgeree ken kendo kept key kgb kmdb knee kth lab label labels lack lackey " +
    "lacy ladle lady laid lair laity lake lam lama lame lament lanai land landau landform landlady " +
    "landmark landsman landsmen lane lap lapdog lapel lark lash lathe lathery laths latish latke " +
    "laud laugh laughs laurel lavish lawman lawmen lawn laxity lay lazy lee legatee lei lend length " +
    "lengthen lengths lens lent lento leprosy lessee levee lgu licensee ligament lshw lspci lsusb " +
    "lsyandeugene ltem lvi lxi lxiv lxix mahatma maid maiden make malady malaria malarial malarkey " +
    "male malefic maleficent malt malty mam mama man mana manacle manana manatee mandala mane mangle " +
    "mango mangy manque mantel mantelshelf mantis mantle map marquee matinee may mayday mcj meh meld " +
    "melee melt meltdown meme memento men mend mendicancy mendicant mensch mental mentee mentor meow " +
    "mortgagee mvp nab nah naif name nap nape naught naughty nautical nay nee negligee neigh neighs " +
    "nemesis nepenthe neural neuralgia neuralgic neuritic neuritis neurosis neurosurgical neurotic " +
    "neuroticism neut ngo nominee oak oana och oci ocn odd odor oem ogle okay oozy orb oriel orient " +
    "oriental orig ornament ornamental ornery osh osprey ossify ostrich otl oversee owl own oxidant " +
    "oxygen pah paid pair paisley pajama pal palatial pale paleo palfrey palsy paltry pan panache " +
    "panama pancake pane panegyric panel pang pansy pant pantheism pantheistic pantie panto pantry " +
    "pap papa papacy papal papaya paperback paperbark papery parolee paucity pay paycheck payday " +
    "payee pci pcmcia pedigree pee peewee peke pelagic pelf pelt pelvic pelvis pen penal penalty " +
    "penchant pend pendant pendent penfriend pent pep peptic perigee pewee pharisee pinch piney " +
    "pinto pinwheel pizzazz pongee pricey prick prig priggish prism prismatic prissy prithee privy " +
    "pro proctor prod prodigal prodigy productivity prof profane proficiency proficient profit " +
    "proforma prorogue prosaic prosocial prosody prosperity prosthesis prosthetic prosy protegee " +
    "proto protozoa protozoan prov proven provident providential proviso prow prowl proxy prudent " +
    "prudential prudish prurient pry psi psoriasis psych psyche psycho psychos psychosis " +
    "psychosocial psychotic psychs puree puttee pwn pzazz qty quack quackery quahog quake quango " +
    "quant quanta quantify quantity quantize quark quarry quarto quash quasi quay quayside queen " +
    "quench query queue quid quip quit rah raid rajah rajahs rake ram ramrod ran ranch rancid " +
    "rancidity rancor rand randy ranee rang rangeland rangy rant rap rapacity rape rapt raptor ray " +
    "razz razzmatazz rckwang rcpt rdp rebel recant recap recent receptivity receptor rectify recto " +
    "rector rectory referee refugee rehab reify reign rel relativism relativistic relativity relay " +
    "relent rem remand remark remedy renal rend rent rental rep repair repairman repairmen repartee " +
    "repel repent repentant reprehend reprisal reproach retiree returnee rgb rhapsodic rhapsodical " +
    "rhapsodize rhapsody rhesus rhetoric rhetorical rhetorician rial rich rick rickety rickshaw " +
    "ricochet riddle ridgy rien riffle rifle rifleman riflemen right rightism rightist righto " +
    "rightsize righty rigid rigidity rigor risen risk risotto risque ritual ritzy rival rivaled " +
    "rivalry rjfqjwkd roach roadbed roadhouse roadie roam roamer roan roar rock rocker rockery " +
    "rocket rockfish rococo rodent rodeo rogue roguery roguish roof rosemary rosy rotgut roti rotor " +
    "roux rowan rowdy rowel ruched ruck ruddy ruffian ruffle ruffled rupee rural rush rusher rusk " +
    "rustic rusticity rustle rustler rustproof rusty rutty rxo said sake salaam salacity salary sale " +
    "saleslady salesman salesmen salt salty salvo sam same samey sanctify sanctity sanctuary sand " +
    "sandal sandhog sandman sandmen sandwich sandy sane sang sangria sans sap saucepan saucy " +
    "sauerkraut saurian say sch schema schematic scheme schlep sci sciatic scientific scissor " +
    "sclerosis sclerotic scorch scorn scotch scow scowl scree scud scuffle scurfy scurry scurvy " +
    "scuttle scuzzy scythe see seedy seethe seigneur seitan self selfie selfish semantic semen " +
    "senator senatorial send sensei sensitivity sensor sensory sensual sent sentient sentry sepal " +
    "sepsis septal septic settee shack shadow shadowy shady shahs shake shakedown shaken shaker " +
    "shale sham shaman shame shamrock shandy shanghai shanty shantytown shape shaped sharia shariah " +
    "shark sharp sharpen sharpener sharper shawl shay shear shebang shebeen sheen sheep sheepdog " +
    "shekel shelve sherbet sheriff sherman shewn shiftctrl ship shipshape shit shitty shoal shock " +
    "shocker shoddy shoehorn shoemaker shoetree shortbread shortchange shortcut shorten shorthand " +
    "shorthorn shortish shorty shovel showdown showgirl showman showmanship showmen shown showoff " +
    "showy shriek shrift shrive shrivel shriven shrug shtick sick sicken sidebar sideburns sideman " +
    "sidemen sidle sigh sighs sight sightread sigma sign signal signaler signatory signature signed " +
    "signer signet signor singletree siren sirocco sirree sisal sissified sissy sitar sitemap situ " +
    "six sixpence sixths sixtieths sixty sizzle skeptic skeptical skepticism skewbald skfm skid skip " +
    "skit skittish skittle slab slack slacken slacker slagheap slake slam slang slangy slant " +
    "slantwise slap slapstick slash slasher slather slavish slay slayer sleek sleep sleeper sleigh " +
    "sleighs sleight slept sleuth sleuths slid slip slipshod slit smack smackdown smarten smarty " +
    "smash smasher smear smelt snack snafu snake snakelike snap snapshot snark snarl sneak sneaker " +
    "snip snit snitch soak soap soapsuds soar social society socket sockeye softback soften softy " +
    "soggy soignee soiree sorbet sordid sorority sorrow sorry sortie sottish soviet sozzled spacial " +
    "spacier spadix spam span spangle spar spark sparrow sparrowhawk sparsity spasm spathe spatial " +
    "spawn spay speak speaker spear spearfish special specialty specie specif specific specificity " +
    "specified specify speck spend spendthrift spent sperm spermatozoa spit spittle sporty sprang " +
    "spray sprayer spree sprig sprite spritz sprocket sprog spruce spry squab squarish squash squawk " +
    "squeak squeal squeegee squelch ssh ssid ssl standee stick stifle stigma stigmatic stir stitch " +
    "stitchery stock stodgy stogie stork storm story stow stucco stuck stud student study stuffy " +
    "sturdy sty suavity subcommittee succor such suchlike suck sucker sucrose sudo sudsy suety " +
    "suffice sufficiency sufficient suffix suffuse sugar suit supercity superficial superrich " +
    "supervisor supervisory surgical surname surprise surtitle survival survive survivor suspend " +
    "suspense sutler suttee suture swab swam swan swap sway swept sweptback swift swig swirl swish " +
    "switch swivel swiz swizz swizzle sworn swot sydney tab tabbouleh tabernacle take taken talc " +
    "tale talent tam tamale tamari tame tan tandem tang tangent tangential tangle tango tangy tansy " +
    "tap tape tapeworm tau taught taut tauten tbsp tchotchke tee tel telco telework temerity tempeh " +
    "ten tenacity tenancy tenant tenantry tench tend tendency tenement tensity tensor tent tenth " +
    "tenths tepee than thane thee their theism theist theistic them thematic theme themself thence " +
    "theora theorem theorist theorize theory therm thermal thermos thesis they thorn three thrice " +
    "thrift thrifty thrive throat throaty throe throttle throttler throw throwback thrown thru " +
    "thrush thrust thruway tick ticket ticktock tidal tidbit tiddler tideland tidemark tidy tieback " +
    "tight tighten tissue titan titch tithe tither titian title titled tittle titty tizz tizzy tmddn " +
    "toady today toddle toddler toddy toffee tofu toggle topee toque torch torment tormentor torn " +
    "tornado tornadoes torpedo torpedoes torpid torpor torque torrid torridity torso torture torus " +
    "tosh total totem toupee towel towhee town townee township townsman townsmen towpath towpaths " +
    "toxic toxicity trainee tree trial triangle triceps trick trickery tricycle trident trifle " +
    "trifocals trig trireme trivalent trivia trivial trochaic trochee trod trot troth trow trowel " +
    "truancy truant truck true truffle trug trustee trusty truth truths try tsmc tsp ttys tuck " +
    "tucked tucker tuque turban turbid turbofan turducken turfy turgid turgidity turkey turmeric " +
    "turn turncoat turnip turps turtle turtledove turtleneck tush tusk tussle tussock tutelary tutor " +
    "tutorial tutorship tutti tutu tux tvn twee twiddle twig twiggy twirl twisty twit twitch two twp " +
    "tyrant tyro ufo ugh uncheck uncial uncle unclean uncut undo undue unfussy unguent unshorn " +
    "unsocial unspecific untidy unwieldy urban urbane uric url urn usb usu usual usurp usury val " +
    "vale valedictorian valedictory valency van vandal vane vape vehemency vehement vela veld venal " +
    "vend vendor vent ventricle viaduct vial viand vicar vicissitude victor victory victual video " +
    "videodisc videotape vigor viral vireo virtual virtue virus viscid viscose viscosity viscus " +
    "visit visitant visitor visor visual vital vitrify vittles vivid vivify vixen vizier vocab vocal " +
    "vodka vogue voguish void vowel voxel vuvuzela waif waistband wait wakana wake waken waldo wale " +
    "walrus wan wand wane wangle wannabee want way web webcam wee weigh weighs weight weighty weir " +
    "weirdie weirdo weld welsh welt wench wend went wep wept whack whale whaler wham wheal whee " +
    "wheel wheelchair wheelwright when whence whether whey whiffletree whip whippletree whit " +
    "whitebait whiten whitey whittle whoopee whorehouse whoreish whorish whorl whoso wick wicked " +
    "wicket widen widow width widths wield wiener wifi wiggle wiggler wight wiglet wirehair wiry " +
    "wish wisp witch witchery withal withe wither witticism witty wizened wlan woof wordy workday " +
    "worker workfare worksite worldview worldwide worm wormlike worn worried worrier worry worship " +
    "worth wotcha woven wowtv wriggle wright wristband writ writhe wroth wry wsj wti wto wussy xci " +
    "xciv xcix xcorps xix xor xvi xxi xxiv xxix xxvi xxxi xxxiv xxxix xxxvi yak yam yang yap yegg " +
    "yen yep yippee ytn zap zither ziti zodiac zorch zwieback zygote zygotic"
  ).split(" "));
  const knownStems = new Set((
    "abu adam ai ami ar as av bafta bb bbk bc be best bgf bgm biology blues btv cbs cd ceo ces cf cg " +
    "cgv cia cm cnbc colormunki creep cut day dc dd ddr dmb dmx drm dvd ebs edid enter esc esp eu fa " +
    "fbi fc fia fm fox ft ftp gdi good gs gt gta gv hbo hd hdc healer hot hz ibk ibs ifa ign imdb " +
    "imf ioc iot iptv irc is issue it jj jtbc kb kbs keb kgc kist km kt ktb ktx la lg lig lng lp lpg " +
    "ls lt mah mb mbc mbps mc mlb mv mvno nc ng nh nhl nll ntsc ocn ok oo ooo oooo os ost pc pcd pd " +
    "pdf philco pin plos pmp ppl prophoto pta rca rec satc sbs science scn see series sf sg shift " +
    "sleuthkit sm smart snl spc srgb ss ssh stx super superdrive sw tab tbc tv tvn txt uae ucc ufo " +
    "un url usb vpn vr wbc webdav wep wpa wwe xx xxx yh yourself ytn"
  ).split(" "));
  const mixedCaseNames = new Set((
    "ARoMD AltF CtrlAltTab CtrlC CtrlN CtrlP CtrlS CtrlShiftU CtrlV CtrlX FAScinate FTIsland IPv IoT " +
    "JoongAng LKe NDISwrapper OoKeEZ PLoS PloS PostScript SaaS ShiftCtrl ShiftDelete ShiftF ShiftTab " +
    "SuperShiftPage SuperTab SuperV UPnP WHy WebDAV WoW XCorps YooHoo anteINCEPTION cG eMMC gamdongB " +
    "iF iMBC iOS ktKIA openSUSE pgGubun sRGB tvN"
  ).split(" "));
  const lowercaseBeforeParticle = new Set((
    "av be cf cg cgv cm dvd ebs gt hot imdb iptv jtbc kbs kt ktx lt mbc mc ocn ost pd sbs science " +
    "series sf sleuthkit sm tbc tv tvn txt xxx"
  ).split(" "));
  const shortBoundaryCues = new Set((
    "b급 b급아 b급치 cg가 cg가마 cg남 cg남무 cg는 cg도 cg로 cg며 cg에 cg쨋 cg쨋든 d라고 e스페 gv너 gv너무 jk와 jk와도 k팬으 mc가 mc는 " +
    "mc들 mc들한 of강 of강추 oo도 oo의 or허 or허무 pd님 pd수 pd수첩 sf영 sf영화 tv로 tv에 tv에나 tv에서 tv이 tv이걸 vs강 vs강력 " +
    "vs거 vs거대 vs건 vs건달 vs구 vs구미 vs군 vs바 vs바보 vs수 vs수여 v만 v만화 xx에 xx에서 xy영 xy영화 x냐짜 x는 x맞 x맞데 x신 x신들 " +
    "x처럼 x헌 x헌터 yb홍 yb홍보 z신 가xx 간지b 간지bb 감동x 강추of 같은sf 개xx 개새x 거jk 거리x 게임cg 고cg 고dd 고yb 곤볼z 공유bb 공포x " +
    "구미vs 국영oh 굳bb 굳굳bb 굿d 굿rr 권v 근성vs 금u 금x 기x 깜빡x 깝다cg 나cg 나pd 노려p 는x 는다b 니고yb 니셜d 님gv 다cg 대박bb " +
    "도ps 독님gv 동x 돼고cg 두mc 뜬금x 라스mc 레tv 려p 류b 르x 리x 리나cg 린이tv 만t 말x 맨vs 머vs 메가xx 메인mc 면bb 명mc 몇m 미vs " +
    "미친x 밌음bb 박bb 반전or 발cg 방금u 병pd 병z 볼z 빡x 사vs 산b 삼류b 상tv 설픈cg 성vs 성x 셜d 쉣x 쉣쉣x 슈타x 스mc 스케k 스타k 스트b " +
    "시x 시맨vs 신cg 씨b 씬x 아yo 았고cg 어준v 었음bb 연기x 열자vs 영oh 영화fu 영화or 영화tv 예산b 올레tv 외쳐ee 우병pd 월e 유bb 은sf " +
    "음bb 이tv 이거jk 이다b 이제xy 이크vs 인mc 인자vs 인치tv 임bb 임cg 자vs 자씨b 장면bb 재미x 저oo 전or 정말x 제xy 졸잼d 좋아yo 주는x " +
    "준v 지b 지bb 지도ps 짜성x 짱b 짱bb 짱임bb 짱짱b 천m 천함bb 쳐ee 최고dd 최신cg 추of 치tv 치한cg 친x 캬b 케k 크vs 타k 타x 태권v 터x " +
    "트b 팅굿rr 포oo 포x 포르x 포머vs 픈cg 한cg 함bb 항상tv 허to 헌터x 형사vs 화or 화tv 훨씬x"
  ).split(" "));

  function isKorean(korean) {
    return koreanWords.has(korean) || additionalSyllables.has(korean) || /^[가-힣]{2,}[ㄱ-ㅎ]?$/.test(korean);
  }

  function detect(raw, korean) {
    if (englishWords.has(raw.toLowerCase()) || /^[A-Z]{2,}$/.test(raw)) return "en";
    return isKorean(korean) ? "ko" : "en";
  }

  const particles = new Set((
    "이 가 은 는 을 를 의 에 에서 에게 한테 께 께서 와 과 하고 이랑 랑 로 으로 " +
    "도 만 부터 까지 보다 처럼 만큼 마다 조차 마저 밖에 이나 나 이라도 라도 이든 든 " +
    "에는 에도 에만 에서는 에서도 에서만 에게는 에게도 한테는 한테도 께서는 " +
    "와는 과는 와도 과도 로는 으로는 로도 으로도 로만 으로만 부터는 까지는 까지도 만으로"
  ).split(" "));
  const attachedNouns = (
    "급 등급 형 식 용 제 판 편 부 류 풍 산 별 호 기 화 성 적 계 층 팀 조 파 군 세대 시리즈 " +
    "키 창 탭 버튼 메뉴 화면 설정 모드 옵션 기능 앱 파일 폴더 문서 버전 서버 계정 코드 " +
    "프로그램 서비스 시스템 모델 장치 포트 단자 케이블 카드 칩 메모리 드라이브 디스크 " +
    "방식 제품 기기 카메라 영상 영화 음악 팝 방송 채널 게임 선수 리그 학점 점수 등"
  ).split(" ");

  const spelling = new Map(Array.from(jamo, (char, i) => [char, keys[i]]));
  for (const [parts, combined] of compounds) {
    spelling.set(combined, spelling.get(parts[0]) + spelling.get(parts[1]));
  }

  function koreanKeys(word) {
    let raw = "";
    for (const syllable of word) {
      const index = syllable.charCodeAt(0) - 0xac00;
      raw += spelling.get(initials[Math.floor(index / 588)]);
      raw += spelling.get(vowels[Math.floor(index / 28) % 21]);
      if (index % 28) raw += spelling.get(finals[index % 28]);
    }
    return raw;
  }

  function endingTrie(words) {
    const root = {};
    for (const word of words) {
      const raw = koreanKeys(word);
      let node = root;
      for (let i = raw.length - 1; i >= 0; i--) node = node[raw[i]] ??= {};
      node.word = word;
    }
    return root;
  }
  const particleTrie = endingTrie(particles);
  const longestKnownStem = Math.max(...Array.from(knownStems, word => word.length));
  const nounTrie = endingTrie(attachedNouns);

  function plausibleStem(stem, suffixKeys) {
    if (/^[A-Z]+$/.test(stem) || englishWords.has(stem.toLowerCase()) || knownStems.has(stem.toLowerCase())) return true;
    // For unfamiliar names require stronger evidence: an English-looking stem
    // and an ending unlikely in English. In particular, "work" ends in 가 (rk).
    if (stem.length < 3 || !/[aeiouy]/i.test(stem)) return false;
    // Avoid swallowing Hangul onsets into a made-up English stem (e.g. Enterzl).
    if (/[^aeiouy]{2}$/i.test(stem) &&
        !/(ch|ck|ct|ft|gh|ld|lf|lk|ll|lm|lp|lt|mb|mp|ms|nd|ng|nk|ns|nt|ph|pt|rb|rd|rk|rl|rm|rn|rp|rs|rt|sh|sk|sm|sp|ss|st|th|ts|xt)$/i.test(stem)) {
      return false;
    }
    const unlikelyEnding = /[^aeiouy]{3}/i.test(suffixKeys) || /^(dp|fh|eh|dl)$/.test(suffixKeys);
    return unlikelyEnding || (/[^aeiouy]$/i.test(stem) && /^[^aeiouy]{2,}$/i.test(suffixKeys));
  }

  // Modifier chords can be written without separators (CtrlF, ShiftCtrl).
  const keyboardLabel = /^(?:ctrl|control|alt|shift|super|meta|cmd|command|option)*(?:ctrl|control|alt|shift|super|meta|cmd|command|option|enter|return|tab|space|backspace|escape|esc|delete|insert|home|end|up|down|left|right|pageup|pagedown|capslock|numlock|fn|[a-z])$/i;

  const lowerEnglishEnding = new RegExp("(?:" + [...englishWords]
    .filter(word => word.length >= 3).sort((a, b) => b.length - a.length).join("|") + ")$");
  const capitalEnding = /[A-Z]+$|[A-Z][a-z]+$/;
  const singleNoun = new Set(attachedNouns.filter(word => word.length === 1));

  // Match the quantity from the first key. A single Latin letter elsewhere is
  // too ambiguous to distinguish reliably from a Korean vowel or final.
  const numeral = [..."일이삼사오육칠팔구십백천만억조"].map(koreanKeys).join("|");
  const quantity = ["몇", "수", "한두", "서너", "두세"].map(koreanKeys).join("|");
  const measure = new RegExp("^((?:" + quantity + ")(?:" + numeral + ")*|(?:" + numeral + ")+)" +
    "(mm|cm|km|mg|kg|ml|ms|nm|um|g|m|t|l|s|h)");
  const shortLabel = /tv|pc|cg|vs|ai|vr|ar|fm|ui|ux|ip|it|pd|mc|dj|os|id|qr|cd|db|of|or|sf|gv|ps|xx|x/g;
  const deviceUse = new RegExp("(?:" + ["용", "형"].map(koreanKeys).join("|") + ")(?:tv|pc)");

  function mixedSpan(prefix, latin, suffix, start) {
    return { language: "mixed", text: prefix + latin + suffix, englishStart: start, englishKeys: latin.length };
  }

  const cueBounds = new Map();
  for (const [fields, units] of [
    ["가로 세로 높이 너비 두께 지름 길이 깊이", "m cm mm"],
    ["거리 반경", "m km"], ["무게 중량", "g kg"], ["부피 용량", "ml l"],
    ["사이즈", "s m l xs xl"], ["용량", "kb mb gb tb"],
  ]) {
    for (const field of fields.split(" ")) {
      for (const unit of units.split(" ")) shortBoundaryCues.add(field + unit);
    }
  }
  for (const cue of shortBoundaryCues) {
    const [, left, label, right] = /^([가-힣]*)([a-z]+)([가-힣]*)$/.exec(cue);
    const leftKeys = koreanKeys(left);
    cueBounds.set(leftKeys + label + koreanKeys(right), { left, right, label, offset: leftKeys.length });
  }
  const cuePattern = new RegExp([...cueBounds.keys()].sort((a, b) => b.length - a.length).join("|"), "g");

  function hintedLower(raw) {
    cuePattern.lastIndex = 0;
    let match;
    while ((match = cuePattern.exec(raw))) {
      cuePattern.lastIndex = match.index + 1;
      const cue = cueBounds.get(match[0]);
      const start = match.index + cue.offset;
      const end = start + cue.label.length;
      if (start < 2 || (end < raw.length && !(keyTable[raw.charCodeAt(end)]?.onset >= 0 &&
          keyTable[raw.charCodeAt(end + 1)]?.vowel >= 0))) continue;
      const prefix = koreanPrefix(raw, start);
      if (!prefix || !prefix.endsWith(cue.left)) continue;
      const tailKeys = raw.slice(end);
      if (!/^[a-zQWERTOP]*$/.test(tailKeys)) continue;
      const suffix = compose(tailKeys);
      if (/^[가-힣]*$/.test(suffix) && suffix.startsWith(cue.right)) return mixedSpan(prefix, cue.label, suffix, start);
    }
    return null;
  }

  function shortLatin(raw, composed) {
    const amount = measure.exec(raw);
    if (amount) {
      const [, head, unit] = amount;
      const korean = compose(head);
      const end = head.length + unit.length;
      const joined = compose(raw.slice(0, end));
      const tailKeys = raw.slice(end);
      const suffix = compose(tailKeys);
      // 만g and 많 are the same keys. Keep complete Korean readings unless a
      // strong quantity cue supports a new syllable formed across the boundary.
      const explicit = korean.startsWith("몇") ||
        (/[십백천만억조]/.test(korean) && (unit === "m" || (korean.length > 1 && unit.length > 1)));
      const ambiguous = /^[가-힣]+$/.test(joined) &&
        (!explicit || (unit.length === 1 && (joined.length <= korean.length || unit !== "m")));
      if (!ambiguous && /^[a-zQWERTOP]*$/.test(tailKeys) &&
          (!suffix || particles.has(suffix) || /^(서|씩|당|쯤|가량|짜리|인가|인지|이면|였|이었|입니)[가-힣]*$/.test(suffix))) {
        return mixedSpan(korean, unit, suffix, head.length);
      }
    }
    const complete = /^[가-힣]+$/.test(composed);
    if (complete && !deviceUse.test(raw)) return null;
    shortLabel.lastIndex = 0;
    let label;
    while ((label = shortLabel.exec(raw))) {
      const start = label.index;
      // A rejected match can overlap the next label.
      shortLabel.lastIndex = start + 1;
      if (start < 2) continue;
      const end = start + label[0].length;
      if (end < raw.length && !(keyTable[raw.charCodeAt(end)]?.onset >= 0 &&
          keyTable[raw.charCodeAt(end + 1)]?.vowel >= 0)) continue;
      // Require evidence in the physical spelling before splitting a lowercase
      // English-looking word (e.g. the "it" at the end of "sleuthkit").
      const stemKeys = raw.slice(0, end);
      if (/[aeiouy]/.test(label[0]) && /[aeiouy]/i.test(stemKeys) &&
          !/[QWERTOP]|q(?!u)|[^aeiouy]{5}|[fvx][^aeiouy]{2}/.test(stemKeys)) continue;
      const prefix = koreanPrefix(raw, start);
      if (!prefix || (prefix.length === 1 && (/[aeiouy]/.test(label[0]) || !isKorean(prefix)))) continue;
      if (complete && !((label[0] === "tv" || label[0] === "pc") && /[용형]$/.test(prefix))) continue;
      const tail = raw.slice(end);
      if (!/^[a-zQWERTOP]*$/.test(tail)) continue;
      const suffix = compose(tail);
      if (/^[가-힣]*$/.test(suffix)) return mixedSpan(prefix, label[0], suffix, start);
    }
    return null;
  }

  function koreanPrefix(raw, end) {
    const keys = raw.slice(0, end);
    if (!/^[a-zQWERTOP]+$/.test(keys) || !/[a-z]/.test(keys) ||
        /^[A-Z][a-z]$/.test(keys) || englishWords.has(keys.toLowerCase())) return "";
    const text = compose(keys);
    return /^[가-힣]+$/.test(text) ? text : "";
  }

  function koreanAroundAcronym(raw, composed) {
    for (const match of raw.matchAll(/[A-Z]+/g)) {
      const acronym = match[0];
      const end = match.index + acronym.length;
      if (match.index < 2 || end === raw.length) continue;
      if (/^[QWERTOP]+$/.test(acronym) && isKorean(composed)) continue;
      const tail = raw.slice(end);
      if (!/^[a-zQWERTOP]+$/.test(tail)) continue;
      const korean = koreanPrefix(raw, match.index);
      if (!korean) continue;
      const suffix = compose(tail);
      if (/^[가-힣]{2,}$/.test(suffix) || particles.has(suffix) || singleNoun.has(suffix)) {
        return { language: "mixed", text: korean + acronym + suffix, englishStart: match.index, englishKeys: acronym.length };
      }
    }
    return null;
  }

  // The Latin span may sit between a Korean name and a particle (채널A에서).
  // Only accept a prefix made entirely of complete Hangul syllables.
  function afterKorean(raw, end, particle, composed, capitalized) {
    const stem = raw.slice(0, end);
    const match = (capitalized ? capitalEnding : lowerEnglishEnding).exec(stem);
    if (!match || match.index < 2) return null;
    const word = match[0];
    const korean = koreanPrefix(raw, match.index);
    if (!korean) return null;
    if (!capitalized && korean.length < 2) return null;
    // QWERTOP also type shifted Korean jamo. Preserve possible Korean readings
    // including when the writer appends a jamo such as ㅋ or ㅉ.
    if (/^[QWERTOPa-z]+$/.test(word) &&
        (/^[가-힣]+$/.test(composed) || (capitalized && isKorean(composed)))) return null;
    return { language: "mixed", text: korean + word + particle, englishStart: match.index, englishKeys: word.length };
  }

  function lexicalCandidate(raw, override = null) {
    const lower = raw.toLowerCase();
    if (override === "en" || (!override && (englishWords.has(lower) || /^[A-Z]+$/.test(raw) ||
        mixedCaseNames.has(raw) ||
        (ambiguousEnglish.has(lower) && (raw === lower ||
          (/^[A-Z][a-z]+$/.test(raw) && !particles.has(compose(raw.slice(1)))))) ||
        (/^[A-Z]/.test(raw) && keyboardLabel.test(raw))))) {
      return { language: "en", text: raw, englishKeys: raw.length };
    }
    if (override === "ko") return { language: "ko", text: compose(raw), englishKeys: 0 };

    const hangulStart = keyTable[raw.charCodeAt(0)]?.onset >= 0 && keyTable[raw.charCodeAt(1)]?.vowel >= 0;
    if (hangulStart) {
      const hinted = hintedLower(raw);
      if (hinted) return hinted;
    }

    // Split repeated chat jamo before composition borrows the first one as a
    // final, for example 두벌식 "영화" + "ㅋㅋ" would otherwise begin "영홬".
    const last = raw[raw.length - 1];
    if (raw.length >= 2 && last === raw[raw.length - 2] && "zgbnmed".includes(last)) {
      let start = raw.length - 2;
      while (start > 0 && raw[start - 1] === last) start--;
      const prefix = raw.slice(0, start);
      const korean = compose(prefix);
      if (!prefix || (/^[a-zQWERTOP]+$/.test(prefix) && /^[가-힣]+$/.test(korean))) {
        return { language: "ko", text: korean + keyTable[last.charCodeAt(0)].char.repeat(raw.length - start), englishKeys: 0 };
      }
    }

    // A complete Hangul word must start with an onset and a vowel.
    let wholeKorean = "";
    if (hangulStart) {
      const text = compose(raw);
      if (isKorean(text)) wholeKorean = text;
      const short = shortLatin(raw, text);
      if (short) return short;
      const capitalized = /[A-Z]/.test(raw);
      if (capitalized) {
        const aroundAcronym = koreanAroundAcronym(raw, text);
        if (aroundAcronym) return aroundAcronym;
        let node = particleTrie;
        let withParticle = null;
        for (let i = raw.length - 1; i > 1; i--) {
          node = node[raw[i]];
          if (!node) break;
          if (node.word) withParticle = afterKorean(raw, i, node.word, text, true) || withParticle;
        }
        if (withParticle) return withParticle;
      }
      if (capitalized || !/^[가-힣]+$/.test(text)) {
        const mixed = afterKorean(raw, raw.length, "", text, capitalized);
        if (mixed) return mixed;
      }
    }
    const capitals = /^[A-Z]+/.exec(raw)?.[0];
    const markedStem = capitals && /[^QWERTOP]/.test(capitals) ? capitals : "";
    if (wholeKorean && !markedStem) {
      let node = particleTrie;
      for (let i = raw.length - 1; i >= 2; i--) {
        node = node[raw[i]];
        if (!node) break;
        if (node.word && lowercaseBeforeParticle.has(raw.slice(0, i))) {
          return { language: "mixed", text: raw.slice(0, i) + node.word, englishKeys: i };
        }
      }
      return { language: "ko", text: wholeKorean, englishKeys: 0 };
    }
    let bestStart = raw.length;
    let bestEnding = "";
    function consider(start, ending, noun = "") {
      if (start >= bestStart) return;
      const stem = raw.slice(0, start);
      const label = (noun === "키" && keyboardLabel.test(stem)) ||
        (start === 1 && (noun === "급" || noun === "형"));
      if (label || plausibleStem(stem, raw.slice(start))) {
        bestStart = start;
        bestEnding = ending;
      }
    }
    function matchNoun(end, particle) {
      let node = nounTrie;
      for (let i = end - 1; i > 0; i--) {
        node = node[raw[i]];
        if (!node) break;
        if (node.word) consider(i, node.word + particle, node.word);
      }
    }
    matchNoun(raw.length, "");
    let node = particleTrie;
    for (let i = raw.length - 1; i > 0; i--) {
      node = node[raw[i]];
      if (!node) break;
      if (node.word) {
        consider(i, node.word);
        matchNoun(i, node.word);
      }
    }
    // Recognized particles/nouns already give an exact boundary. For an
    // unfamiliar Korean continuation, prefer a known Latin stem or explicit
    // acronym, including one-syllable nouns and inflected forms.
    const identified = bestEnding && (knownStems.has(lower.slice(0, bestStart)) ||
      englishWords.has(lower.slice(0, bestStart)) || /^[A-Z]+$/.test(raw.slice(0, bestStart)));
    if ((!wholeKorean || markedStem) && !identified) {
      const end = Math.min(raw.length - 2, bestStart - 1, Math.max(longestKnownStem, markedStem.length, 1));
      for (let split = end; split > 0; split = Math.min(split - 1, longestKnownStem)) {
        const known = knownStems.has(lower.slice(0, split));
        const acronym = split === markedStem.length;
        if (!known && !acronym && split !== 1) continue;
        const tailKeys = raw.slice(split);
        if (!/^[a-zQWERTOP]+$/.test(tailKeys)) continue;
        const tail = compose(tailKeys);
        if (!/^[가-힣]+$/.test(tail)) continue;
        if (!particles.has(tail) && (englishWords.has(tailKeys) || ambiguousEnglish.has(tailKeys))) continue;
        if (split === 1 && !acronym && !/^(급|형|번|팝|램|같|키|팀)/.test(tail) && !particles.has(tail)) continue;
        if (tail.length === 1 && !isKorean(tail) && !singleNoun.has(tail) && !particles.has(tail)) continue;
        bestStart = split;
        bestEnding = tail;
        break;
      }
    }
    if (bestEnding) {
      return { language: "mixed", text: raw.slice(0, bestStart) + bestEnding, englishKeys: bestStart };
    }
    if (wholeKorean) return { language: "ko", text: wholeKorean, englishKeys: 0 };
    return { language: "en", text: raw, englishKeys: raw.length };
  }

  const sizePrefix = /^(xxxl|xxl|xxs|xl|xs|[sml])/i;
  const sizeNoun = /^(?:사이즈|싸이즈|사이주|크기)[가-힣]*$/;
  const sizeTail = /^(?:인데|인데도|인데요|입니다|이고|이라|라서|사서|입니|입었|샀)[가-힣]*$/;
  const explicitSize = /(?:사이즈|싸이즈|치수|정사이즈|크기|사이징|size)|^(?:xxxl|xxl|xxs|xl|xs|[sml])$/i;
  const fitCue = /^(?:주문|구매|구입|교환|선택|착용|입었|입엇|입으|입는|입어|시켰|샀|삿|사려|골랐|품절|넉넉|작아|크게|한치수|오버핏|정핏)/;
  const usualSize = /^(?:평소|평소에|평소엔|평소에는|보통|상하의)$/;
  const teeCue = /^(?:흰|하얀|검은|검정|무지|면|이너|그래픽|프린팅|줄무늬|스트라이프)$/;

  function sizeReading(raw) {
    const label = sizePrefix.exec(raw)?.[0];
    if (!label) return null;
    const keys = raw.slice(label.length);
    if (!/^[a-zQWERTOP]*$/.test(keys)) return null;
    const tail = compose(keys);
    const attached = sizeNoun.test(tail) || /^(?:중에|고민)[가-힣]*$/.test(tail);
    if (tail && !attached && !particles.has(tail) && !sizeTail.test(tail)) return null;
    return { label, tail, attached };
  }

  const measurement = /(?:^|[^0-9])(?:1[4-9]\d\s*(?:cm|센티|센치)?\s*(?:[/, -]|에)\s*(?:[3-9]\d|1[01]\d)(?!\d)|1[4-9]\d\s*(?:cm|센치|센티|기준|이상)|(?:[3-9]\d|1[01]\d)\s*(?:kg|키로|킬로))/i;
  const alternatives = /(?:^|[^a-z])(?:[2-9]?xl|xxl|xs|[sml])(?:과|와|랑|이랑|이나|하고|할까|부터|보단|대신|샀다가|사고|주문|도 맞|로가|나 |[,./~ -]+$)/i;
  const fitDescription = /체격|체형|스펙|오버핏|루즈핏|정핏|큰편|사이즈표|레이어드하|입고싶|입으려/;
  const fitResult = /^(?:저스트|루즈핏|정핏|널널|딱맞|잘맞|큰편|시킵|시키|시켯|사세요|사시면|재구입|고민하)/;
  const garmentUse = /^(?:몇\s*(?:개|장|벌)|한장|두장|한벌|안에|위에|셔츠|나는|나서|나지|나요|난다)/;
  const garmentModifier = /^(?:실켓|레이어드|레이어드용|기본|반폴라|브이넥|라운드넥)$/;
  // Restrict broad words such as 추천 to a nearby fit or measurement cue.
  const fitContext = /사이즈|싸이즈|치수|스펙|스팩|핏|어깨|체형|체격|몸무게|기장|키크|키가|키에|입고싶|입을려|입으려|넉넉|박시|오버하게|상체|배나온|레이어드|힙하게|크게 입|팔 길|오버로|어좁/;
  const sizeChoice = /^(?:했(?:습|는|음|으면)|하(?:니|면|셔|시)|해도|[갔갓](?:고|는|더)|가(?:니|길|셔|는게)|시(?:킬|켜)|낙낙|클줄|작을듯|이상으로|딱(?:이|맞)|라서$)/;
  const fitAdvice = /^(?:추천|강추|사(?:길|서|는|시|셔)|살짝|적당|약간|무조건|바로|정말|아주|나$|라$|이랑|로$|가$|도$|는$|임에도|일반|편[하안]|맞습|안사|여성분|남성분|꼭|좋|삼$|입니다)/;
  const sizeComparison = /^(?:(?:나|이랑|과|와) (?:[smlx]+|고민)|로 (?:교환|바꿨|했다)|도 (?:작|크)|는 반품|(?:xxl|[sml])(?:중|고민))/i;
  const sizeHeading = /(?:사이즈|싸이즈|치수)\s*:\s*$|(?:^|\D)(?:9[05]|1[01][05]|120)\s*\(\s*$|(?:^|\s)상의(?:를)?\s*$/;
  const clothingNumber = /(?:상의|평소|보통)\s*(?:9[05]|1[01][05]|120)(?!\d)|(?:^|\D)1[4-9]\d(?:이면|이상|\s*(?:초반|중반|후반))|(?:^|\D)1[4-9]\d\s*[/ ]\s*(?:몸무게)?\d{2}(?!\d)|키\s*1[4-9]\d\s*(?:[/ ]\s*)?몸무게\s*\d{2,3}/;
  const shirtDescription = /(?:로고|반팔|긴팔|크루넥|기능성|두꺼운|얇은|똑같은|숏기장에)$|^(?:긴|짧은|싼|다른|이런|그런|박시한|크롭)$/;
  const shirtColor = /^(?:흰색|검은색|검정색|핑크색|회색|남색|파란색|빨간색)$/;
  const wearingShirt = /^(?:입어|입으|입는|입고|입을|받쳐|비치|가$)/;
  const visibleSign = /^(?:(?:잘|팍|뽝)\s+)?(?:안\s*)?(?:나(?:는|지|서|고|요|게|네)|난(?:다|다고)|날(?:까|듯|$)|남$)/;
  const bodyComparison = /(?:체격|덩치|마른사람|키.{0,8}비슷|체형.{0,6}기준|스펙.{0,6}비슷)/;

  function candidate(raw, override = null, left = [], right = "", trail = "") {
    if (!override) {
      const size = sizeReading(raw);
      if (size) {
        const last = left[left.length - 1] || "";
        const xl = size.label === "xl";
        const multiplier = xl && /(?:^|\D)[2-9]$/.test(trail);
        const tee = xl && (teeCue.test(last) || garmentModifier.test(last) || garmentUse.test(right) ||
          shirtDescription.test(last) || right.startsWith("자체") ||
          ((shirtColor.test(last) || /기본 (?:블랙|화이트) $/.test(trail)) && (fitCue.test(right) || wearingShirt.test(right))) ||
          (/(?:안에(?: 무조건)?|안에 [가-힣]+운|어떤) $/.test(trail) && wearingShirt.test(right)) ||
          (/^(?:입는|입었던|구입하는)$/.test(last) && (!right || right.startsWith("중에"))) ||
          visibleSign.test(right) || /^(?:하나(?:만|씩)?$|뒤에)/.test(right) ||
          (/샀는데$/.test(last) && /^(?:예쁘|이쁘)/.test(right)) ||
          (usualSize.test(last) && /^(?:[sml]|xx?l)사이즈/i.test(right)) ||
          (/샀으면$/.test(last) && right === "입고") ||
          (usualSize.test(last) && /^[19]$/.test(right)));
        const extended = xl && (sizeHeading.test(trail) || sizeChoice.test(right) ||
          sizeComparison.test(right) || (last === "티" && right === "1") ||
          (/^(?:티셔츠|자켓|재킷|점퍼)$/.test(last) && /^(?:후기|핏)/.test(right)) ||
          clothingNumber.test(trail) || (fitContext.test(trail) && fitAdvice.test(right)) ||
          measurement.test(trail) || alternatives.test(trail) || bodyComparison.test(trail) ||
          /(?:^|\D)[2-9]xl\S*\s/i.test(trail) || fitResult.test(right) ||
          (fitDescription.test(trail) && /^(?:추천|사|가|골|잘|딱|적당|보다는|원하)/.test(right)));
        if (size.attached || multiplier || (!tee && (extended || left.some(w => explicitSize.test(w)) ||
            explicitSize.test(right) || usualSize.test(last) || fitCue.test(last) || fitCue.test(right)))) {
          return { language: size.tail ? "mixed" : "en", text: size.label + size.tail, englishKeys: size.label.length };
        }
      }
    }
    return lexicalCandidate(raw, override);
  }

  function nextOverride(raw, override, left = [], right = "", trail = "") {
    const automatic = candidate(raw, null, left, right, trail).language;
    if (automatic === "mixed") {
      if (!override) return "en";
      return override === "en" ? "ko" : null;
    }
    return (override || automatic) === "ko" ? "en" : "ko";
  }

  // Keep the ambiguous label and its following space in preedit. A short
  // linking word can extend the window by one word before the label commits.
  class TypingSession {
    constructor(context = "both") {
      this.context = context;
      this.reset();
    }
    reset() {
      this.left = [];
      this.trail = "";
      this.pending = "";
      this.linkWord = null;
      this.raw = "";
      this.override = null;
      this.current = null;
      this.prefix = "";
    }
    remember(text) {
      if (this.context !== "none") this.left = [...this.left, text.slice(-48)].slice(-2);
    }
    pendingWords(right) {
      const context = this.linkWord ? this.linkWord.text + " " + right : right;
      const prior = candidate(this.pending, null, this.left, context.trimEnd(), this.trail).text;
      return this.linkWord ? [prior, this.linkWord.text] : [prior];
    }
    refresh() {
      this.current = this.raw ? candidate(this.raw, this.override, this.left, "", this.trail) : null;
      this.prefix = "";
      if (this.pending) {
        const words = this.pendingWords(this.current?.text || "");
        this.prefix = words.join(" ") + " ";
        if (this.raw) this.current = candidate(this.raw, this.override, [...this.left, ...words].slice(-2), "", this.trail + this.prefix);
      }
    }
    press(key) {
      let commit = "";
      let handled = true;
      if (this.trail.endsWith(".") && (key === "space" || (/\d\.$/.test(this.trail) && !/^\d$/.test(key)))) {
        this.trail = "";
      }
      if (key === "escape" && this.pending && !this.raw) {
        this.reset();
      } else if (/^[a-z]$/i.test(key)) {
        this.raw += key;
      } else if (key === "backspace" && (this.raw || this.pending)) {
        if (this.raw) this.raw = this.raw.slice(0, -1);
        else if (this.linkWord) {
          this.raw = this.linkWord.raw;
          this.linkWord = null;
        } else {
          this.raw = this.pending;
          this.pending = "";
        }
        if (!this.raw) this.override = null;
      } else if (key === "toggle" && this.raw) {
        const left = this.pending ? [...this.left, ...this.prefix.trimEnd().split(" ")].slice(-2) : this.left;
        this.override = nextOverride(this.raw, this.override, left, "", this.trail + this.prefix);
      } else if (key === "space" && this.pending === "xl" && !this.linkWord && !this.override &&
                 /^(?:안|잘|팍|뽝|나|이랑|과|와|로|도|는)$/.test(this.current?.text || "")) {
        // An adverb or detached particle needs its complement (티 안 나는, xl 로 교환).
        this.linkWord = { raw: this.raw, text: this.current.text };
        this.raw = "";
      } else {
        const hasWord = Boolean(this.raw);
        if (this.pending) {
          // Escape cancels the current word, so it must not supply right context.
          if (key === "escape" || (!hasWord && /^\d$/.test(key))) {
            this.prefix = this.pendingWords(key === "escape" ? "" : key).join(" ") + " ";
          }
          commit = this.prefix;
          for (const word of commit.trimEnd().split(" ")) this.remember(word);
          this.linkWord = null;
          if (this.context !== "none") this.trail = (this.trail + commit).slice(-40);
          this.pending = "";
        }
        const size = key === "space" && this.context === "both" && !this.override && sizeReading(this.raw);
        if (size && !size.attached && lexicalCandidate(this.raw).text !== size.label + size.tail) {
          this.pending = this.raw;
        } else {
          const word = this.current && key !== "escape" ? this.current.text : "";
          if (this.current && key !== "escape") {
            commit += this.current.text;
            if (key === "space") this.remember(this.current.text);
          }
          handled = hasWord && (key === "boundary" || key === "escape");
          if (key !== "space" || !hasWord) this.left = [];
          // Digits are passed straight to the client. Retain only a short
          // local suffix for measurements, multipliers and size lists.
          if (this.context !== "none") {
            const before = (this.trail + word).slice(-40);
            if (key === "space" || /^\d$/.test(key) ||
                (key === ":" && /(?:사이즈|싸이즈|치수)\s*$/.test(before)) ||
                (key === "(" && /(?:^|\D)(?:9[05]|1[01][05]|120)\s*$/.test(before)) ||
                (/^[,./~-]$/.test(key) && /(?:\d|(?:^|[^a-z])(?:[2-9]?xl|xxl|xs|[sml]))\s*$/i.test(before))) {
              this.trail = (before + (key === "space" ? " " : key)).slice(-40);
            } else this.trail = "";
          }
        }
        this.raw = "";
        this.override = null;
      }
      this.refresh();
      return { commit, handled, text: this.prefix + (this.current?.text || ""),
        language: this.current?.language, forced: Boolean(this.override) };
    }
  }
  return { compose, detect, candidate, lexicalCandidate, nextOverride, TypingSession };
})();

if (typeof module !== "undefined") module.exports = Dubeolsik;
