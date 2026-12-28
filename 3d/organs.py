"""Ағза модельдерінің тізімі. Әр жол: id|қазақша|латынша|түсі|қысқаша түсінік|Z-Anatomy нысандары (үтірмен, * – кез келген жалғасы).
Түстер – көрнекі, тірі тін түсіне жақын; '-' белгісімен басталған бөлік әдепкіде жасырын."""
SETS = {
'heart': dict(kk='Жүрек', ru='Сердце', la='cor', en='heart', syn='жүректің камералары,қақпақша,клапан,қарынша,жүрекше,аорта,миокард', size='ұзындығы шамамен 12 см', about='Жүректің төрт камерасы, қақпақшалары, ірі тамырлары мен тәждік артериялары.', view=(0,.05,1), parts='''
right_atrium|Оң жүрекше|atrium dextrum|7d3b46|Оң жүрекше денеден келген оттегісі аз қанды қабылдайды.|Right atrium
left_atrium|Сол жүрекше|atrium sinistrum|a8403c|Сол жүрекше өкпеден келген оттегіге бай қанды қабылдайды.|Left atrium
right_ventricle|Оң қарынша|ventriculus dexter|8f3b41|Оң қарынша қанды өкпеге айдайды.|Right ventricle
left_ventricle|Сол қарынша|ventriculus sinister|b0433b|Сол қарыншаның қабырғасы ең қалың, ол қанды бүкіл денеге айдайды.|Left ventricle
tricuspid|Үш жармалы қақпақша|valva tricuspidalis|e2c9a8|Үш жармалы қақпақша қанды оң қарыншадан оң жүрекшеге кері жібермейді.|*right atrioventricular valve
mitral|Қос жармалы қақпақша|valva mitralis|e2c9a8|Қос жармалы қақпақша сол жүрекше мен сол қарыншаның арасында тұр.|*left atrioventricular valve
pulmonary_valve|Өкпе діңінің қақпақшасы|valva trunci pulmonalis|dcc09c|Бұл қақпақша қанның өкпе діңінен оң қарыншаға қайтуын тоқтатады.|*leaflet of pulmonary valve
aortic_valve|Қолқа қақпақшасы|valva aortae|dcc09c|Қолқа қақпақшасы қанды сол қарыншаға кері жібермейді.|Left coronary leaflet,Right coronary leaflet,Non-coronary leaflet
papillary|Емізікше бұлшықеттер|musculi papillares|9c3a35|Емізікше бұлшықеттер қақпақша жармаларының аударылып кетуіне жол бермейді.|*papillary muscle*
aorta|Қолқа|aorta|c8322c|Қолқа – денедегі ең ірі артерия, сол қарыншадан басталады.|Ascending aorta,Aortic arch
pulmonary_trunk|Өкпе діңі|truncus pulmonalis|4a5f9e|Өкпе діңі оттегісі аз қанды өкпеге апарады.|Pulmonary trunk,Bifurcation of pulmonary trunk,Left pulmonary artery,Right pulmonary artery
vena_cava|Қуыс веналар|venae cavae|3d4f8c|Қуыс веналар денеден жиналған қанды оң жүрекшеге құяды.|Superior vena cava,Inferior vena cava (thoracic part)
pulmonary_veins|Өкпе веналары|venae pulmonales|c4504a|Өкпе веналары оттегіге бай қанды сол жүрекшеге әкеледі.|Left superior pulmonary vein,Left inferior pulmonary vein,Right superior pulmonary vein,Right inferior pulmonary vein
coronary|Тәждік артериялар|arteriae coronariae|e0402f|Тәждік артериялар жүрек етінің өзін қанмен қоректендіреді. Олар бітелсе, инфаркт болады.|Left coronary artery,Right coronary artery,Anterior interventricular artery,Circumflex artery of heart,Septal branches of anterior interventricular artery
cardiac_veins|Жүрек веналары|venae cordis|4b5fa8|Жүрек веналары жүрек етінен қанды жинап, тәж қойнауына құяды.|Coronary sinus,Great cardiac vein,Middle cardiac vein,Small cardiac vein,Inferior vein of left ventricle*
'''),
'brain': dict(kk='Ми', ru='Головной мозг', la='encephalon', en='brain', syn='ми бөліктері,мишық,гипоталамус,гиппокамп,ми қыртысы,кора,бағана', size='ұзындығы шамамен 17 см', about='Ми сыңарларының бөліктері, мишық, ми бағанасы және терең құрылымдар.', skip=r'artery|arterial|vein|muscle|fascia|branch|nerve|orbicularis|Orbital septum|Orbitalis|Orbital fat|region', view=(-1,.25,.35), parts='''
frontal|Маңдай бөлігі|lobus frontalis|d9a49b|Маңдай бөлігі ойлау, жоспарлау және қимыл үшін жауап береді.|*frontal gyrus*,*Precentral*,*frontomarginal*,*Orbital*,*orbital*,Straight gyrus*,*ubcallosal*,*Frontal pole*,*frontopolar*,*Paracentral*,*Lat_Fis*,*precentral sulcus*,*frontal sulcus*
parietal|Төбе бөлігі|lobus parietalis|dfb59b|Төбе бөлігі терідегі сезім мен денеңнің қалпын сезеді.|*parietal*,*Postcentral*,*postcentral*,*Angular*,*Supramarginal*,Precuneus*,*ntraparietal*,Central sulcus*
temporal|Самай бөлігі|lobus temporalis|cf9d8e|Самай бөлігі есту, сөзді түсіну және жад үшін керек.|*temporal*,*ccipitotemporal*,Collateral sulcus*
occipital|Шүйде бөлігі|lobus occipitalis|d7a9ac|Шүйде бөлігі көзден келген суретті өңдейді.|*occipital*,Cuneus*,Calcarine*,*Lingual*
insula|Аралша|insula|c98f86|Аралша самай мен маңдай бөлігінің астында жасырынып жатыр, дәм мен ішкі сезімге қатысады.|Insula*,*nsular gyr*,Circular sulcus of insula*
cingulate|Белдеу қатпары|gyrus cinguli|d49a8a|Белдеу қатпары эмоция мен ауырғанды қабылдауға қатысады.|Cingulate*,Pericallosal*
corpus_callosum|Сүйелді дене|corpus callosum|efe3cf|Сүйелді дене мидың екі сыңарын байланыстырады.|Corpus callosum,Anterior commissure,Posterior commissure
thalamus|Таламус|thalamus|c58a72|Таламус – сезім сигналдарын қыртысқа бөліп беретін бекет.|Thalamus,*geniculate body
hypothalamus|Гипоталамус|hypothalamus|d06a5a|Гипоталамус аштықты, шөлді, температураны және гормондарды басқарады.|Hypothalamus,Mamillary body
hippocampus|Гиппокамп|hippocampus|c97f4f|Гиппокамп жаңа ақпаратты ұзақ жадқа көшіреді.|Hippocampus,Fornix
basal|Базальды ядролар|nuclei basales|b87c62|Базальды ядролар қимылды реттейді.|Caudate nucleus,Globus pallidus,Putamen,Amygdaloid body
ventricles|Ми қарыншалары|ventriculi cerebri|6fa5c4|Ми қарыншаларында ми-жұлын сұйықтығы түзіледі.|Third ventricle,Fourth ventricle,Lateral ventricle*,Aqueduct of midbrain
pituitary|Гипофиз|hypophysis|e0a04a|Гипофиз – басқа бездерге бұйрық беретін басты без.|Adenohypophysis,Neurohypophysis
cerebellum|Мишық|cerebellum|c58f83|Мишық тепе-теңдік пен қимылдың дәлдігін сақтайды.|*semilunar lobule,*quadrangular lobule,Biventral lobule,Gracile lobule,Central lobule,Culmen,Declive,Flocculus,Folium of vermis,Lingula of cerebellum,Nodule of vermis,Pyramis of vermis,Tuber*,Tonsil of cerebellum,Uvula of vermis,Peduncle of flocculus,*cerebellar peduncle
midbrain|Ортаңғы ми|mesencephalon|e0c2a4|Ортаңғы ми көз қимылын басқарады.|Midbrain,Superior colliculus,Inferior colliculus,Base of peduncle
pons|Көпір|pons|dcb994|Көпір мидың бөліктерін байланыстырады, үшкіл жүйке осы жерден шығады.|Pons
medulla|Сопақша ми|medulla oblongata|d6ad88|Сопақша ми тыныс алу мен жүрек соғуын басқарады.|Medulla oblongata,Olive,Pyramid of medulla oblongata
'''),
'lungs': dict(kk='Өкпе мен тыныс жолдары', ru='Лёгкие и дыхательные пути', la='systema respiratorium', en='lungs and airways', syn='өкпе,кеңірдек,ауатамыр,бронх,трахея,тыныс алу,диафрагма,көкет', size='өкпенің биіктігі шамамен 25 см', about='Өкпе бөліктері, кеңірдек, бронхтар, көмей және көкет.', view=(0,.05,1), parts='''
right_upper|Оң өкпенің жоғарғы бөлігі|lobus superior pulmonis dextri|d9918c|Оң өкпеде үш бөлік бар, бұл – жоғарғысы.|Superior lobe of right lung
right_middle|Оң өкпенің ортаңғы бөлігі|lobus medius pulmonis dextri|cf857f|Ортаңғы бөлік тек оң өкпеде болады.|Middle lobe of right lung
right_lower|Оң өкпенің төменгі бөлігі|lobus inferior pulmonis dextri|c47a76|Оң өкпенің төменгі бөлігі көкетке тіреліп тұр.|Inferior lobe of right lung
left_upper|Сол өкпенің жоғарғы бөлігі|lobus superior pulmonis sinistri|d9918c|Сол өкпеде екі ғана бөлік бар, себебі қасында жүрек тұр.|Superior lobe of left lung
left_lower|Сол өкпенің төменгі бөлігі|lobus inferior pulmonis sinistri|c47a76|Бұл сол өкпенің төменгі бөлігі.|Inferior lobe of left lung
larynx|Көмей|larynx|e6dcc2|Көмейде дауыс шығады, ол тамақтың кеңірдекке түсуіне жол бермейді.|Thyroid cartilage,Cricoid cartilage,Arytenoid cartilage,Epiglottis,Corniculate cartilage
trachea|Кеңірдек|trachea|e4d3bb|Кеңірдек ауаны көмейден бронхтарға өткізеді, шеміршек сақиналары оны ашық ұстайды.|Trachea
bronchi|Бронхтар|bronchi|dcc3a4|Бронхтар ағаш бұтағындай тарамдалып, ауаны өкпеге таратады.|*bronchus*
diaphragm|Көкет|diaphragma|a34b42|Көкет – басты тыныс бұлшықеті. Ол жиырылса, ауа ішке кіреді.|Diaphragm
'''),
'digestive': dict(kk='Асқорыту жүйесі', ru='Пищеварительная система', la='systema digestorium', en='digestive system', syn='асқазан,ішек,бауыр,ұйқы безі,өңеш,өт қабы,соқыр ішек,аппендикс', size='асқазан бос кезде шамамен 25 см', about='Тілден тоқ ішекке дейінгі ас жолы, бауыр, өт қабы және ұйқы безі.', view=(0,.05,1), parts='''
tongue|Тіл|lingua|c8625c|Тіл асты араластырып, жұтуға көмектеседі.|Tongue
salivary|Сілекей бездері|glandulae salivariae|e0b27a|Сілекей бездері сілекей шығарады, оның амилазасы крахмалды ыдырата бастайды.|Parotid gland,Submandibular gland,Sublingual gland
oesophagus|Өңеш|oesophagus|c98074|Өңеш жұтылған асты асқазанға итереді.|Oesophagus
stomach|Асқазан|gaster|d0776a|Асқазанда қышқыл мен пепсин ақуызды ыдыратады.|Stomach
duodenum|Он екі елі ішек|duodenum|dc9a7a|Он екі елі ішекке өт пен ұйқы безінің сөлі құйылады.|Duodenum
small|Аш ішек|jejunum et ileum|e2a68a|Аш ішекте қоректің көбі қанға сіңеді.|Jejunum,Ileum
colon|Тоқ ішек|colon|c48a6c|Тоқ ішек суды қайта сіңіреді.|Ascending colon,Transverse colon,Descending colon,Sigmoid colon,Caecum,*taenia
appendix|Соқыр ішек өсіндісі|appendix vermiformis|e07b52|Бұл – соқыр ішектің құрт тәрізді өсіндісі. Қабынса, аппендицит деп аталады.|Vermiform appendix
liver|Бауыр|hepar|7a332b|Бауыр – ең ірі без: өт түзеді, уды зарарсыздандырады, глюкозаны қорға сақтайды.|Liver
gallbladder|Өт қабы|vesica biliaris|5f8a4a|Өт қабы өтті жинап, майлы ас келгенде шығарады.|Gallbladder,Bile duct
pancreas|Ұйқы безі|pancreas|e3b46c|Ұйқы безі ас қорыту ферменттерін және инсулинді шығарады.|Pancreas,Pancreatic duct
'''),
'kidneys': dict(kk='Бүйрек және зәр жүйесі', ru='Почки и мочевая система', la='systema urinarium', en='kidneys', syn='бүйрек,несепағар,қуық,бүйрек үсті безі,зәр', size='бүйректің ұзындығы шамамен 11 см', about='Екі бүйрек, несепағарлар, қуық және оларды қоректендіретін тамырлар.', view=(0,.05,1), parts='''
kidney|Бүйрек|ren|8c3f38|Бүйрек қанды сүзіп, артық су мен қалдықтан зәр түзеді.|Kidney
pelvis|Бүйрек түбегі|pelvis renalis|e3c07a|Бүйрек түбегі түзілген зәрді жинайды.|Renal pelvis
ureter|Несепағар|ureter|e0b05e|Несепағар зәрді бүйректен қуыққа жеткізеді.|Ureter
bladder|Қуық|vesica urinaria|d69a80|Қуық зәрді жинап тұрады.|Urinary bladder
adrenal|Бүйрек үсті безі|glandula suprarenalis|e2a13e|Бүйрек үсті безі адреналин мен кортизол шығарады.|Suprarenal gland
artery|Бүйрек артериясы мен қолқа|arteria renalis|c8322c|Бүйрек артериясы қолқадан шығып, сүзілетін қанды әкеледі.|Abdominal aorta,Left renal artery,Right renal artery,*branch of renal artery,Intrarenal arteries*
vein|Бүйрек венасы|vena renalis|3d4f8c|Бүйрек венасы тазарған қанды төменгі қуыс венаға құяды.|Inferior vena cava (abdominal part),Left renal vein,Right renal vein,Intrarenal veins*
'''),
'skull': dict(kk='Бассүйек', ru='Череп', la='cranium', en='skull', syn='бас сүйек,жақ сүйегі,төменгі жақ,жоғарғы жақ,самай сүйегі,сына тәрізді сүйек', size='ұзындығы шамамен 18 см', about='Ми және бет бассүйегінің барлық сүйегі, екі жақ пен тістер.', view=(-.75,.1,1), parts='''
frontal|Маңдай сүйек|os frontale|e6d3ae|Маңдай сүйек маңдайды және көз ұясының төбесін құрайды.|Frontal bone
parietal|Төбе сүйек|os parietale|dfc79c|Екі төбе сүйек бассүйектің төбесін жабады.|Parietal bone
occipital|Шүйде сүйек|os occipitale|d6bb8d|Шүйде сүйекте үлкен тесік бар, ми сол арқылы жұлынға жалғасады.|Occipital bone
temporal|Самай сүйек|os temporale|d9b27c|Самай сүйекте есту мүшесі және төменгі жақ буынының ойығы орналасқан.|Temporal bone
sphenoid|Сына тәрізді сүйек|os sphenoidale|c99a62|Сына тәрізді сүйек бассүйектің ортасында жатыр, оның шұңқырында гипофиз тұрады.|Sphenoid bone
ethmoid|Торлы сүйек|os ethmoidale|b98a5c|Торлы сүйек мұрын қуысы мен көз ұясын бөліп тұр.|Ethmoid bone
nasal|Мұрын сүйегі|os nasale|eadab8|Мұрын сүйегі мұрынның қырын құрайды.|Nasal bone
lacrimal|Көз жасы сүйегі|os lacrimale|c7a274|Көз жасы сүйегі – бет сүйектерінің ең кішісі.|Lacrimal bone
zygomatic|Бет сүйек|os zygomaticum|e0be86|Бет сүйек бетті шығыңқы етіп, шайнау бұлшықетіне тірек болады.|Zygomatic bone
maxilla|Жоғарғы жақ|maxilla|ead2a2|Жоғарғы жақта жоғарғы тістер мен гаймор қуысы орналасқан.|Maxilla
palatine|Таңдай сүйегі|os palatinum|d2ab74|Таңдай сүйегі қатты таңдайдың артқы бөлігін құрайды.|Palatine bone
vomer|Желбезек сүйек|vomer|c9a067|Желбезек сүйек мұрын қуысын екіге бөледі.|Vomer,Inferior nasal concha bone
mandible|Төменгі жақ|mandibula|f0dcb0|Төменгі жақ – бассүйектің жалғыз қозғалатын сүйегі.|Mandible
hyoid|Тіл асты сүйегі|os hyoideum|dcc090|Тіл асты сүйегі басқа сүйекке жалғаспайды, бұлшықеттерге ілініп тұр.|Hyoid bone
upper_teeth|Жоғарғы тістер|dentes superiores|f7f2e4|Жоғарғы тістер жоғарғы жақтың ұяларында отырады.|Upper medial incisor,Upper lateral incisor,Upper canine,Upper first premolar,Upper second premolar,Upper first molar tooth,Upper second molar tooth,Upper third molar tooth
lower_teeth|Төменгі тістер|dentes inferiores|f7f2e4|Төменгі тістер төменгі жақпен бірге қозғалады.|Lower medial incisor,Lower lateral incisor,Lower canine,Lower first premolar,Lower second premolar,Lower first molar tooth,Lower second molar tooth,Lower third molar tooth
'''),
'dentition': dict(kk='Тіс қатарлары', ru='Зубные ряды', la='arcus dentales', en='dental arches', syn='тістер,күрек тіс,ит тіс,азу тіс,кіші азу,тіс формуласы,окклюзия,прикус', size='тіс доғасының ені шамамен 6 см', about='Жоғарғы және төменгі тістер топтарымен, екі жақ сүйек.', view=(-.55,.05,1), parts='''
upper_incisors|Жоғарғы күрек тістер|dentes incisivi superiores|f8f3e6|Күрек тістер асты тістеп үзеді, түбірі біреу.|Upper medial incisor,Upper lateral incisor
lower_incisors|Төменгі күрек тістер|dentes incisivi inferiores|f8f3e6|Төменгі күрек тістер – ең жіңішке тістер.|Lower medial incisor,Lower lateral incisor
upper_canines|Жоғарғы ит тістер|dentes canini superiores|f3e8cf|Ит тістің түбірі ең ұзын, ол асты жұлады.|Upper canine
lower_canines|Төменгі ит тістер|dentes canini inferiores|f3e8cf|Төменгі ит тіс жоғарғысының алдында тұрады.|Lower canine
upper_premolars|Жоғарғы кіші азу тістер|dentes premolares superiores|f5ecd8|Кіші азу тістер асты уатады, сүт тістерде болмайды.|Upper *premolar
lower_premolars|Төменгі кіші азу тістер|dentes premolares inferiores|f5ecd8|Төменгі кіші азудың көбіне бір түбірі болады.|Lower *premolar
upper_molars|Жоғарғы үлкен азу тістер|dentes molares superiores|f7efdc|Жоғарғы үлкен азуда көбіне үш түбір болады.|Upper first molar tooth,Upper second molar tooth,Upper third molar tooth
lower_molars|Төменгі үлкен азу тістер|dentes molares inferiores|f7efdc|Төменгі үлкен азуда көбіне екі түбір болады.|Lower first molar tooth,Lower second molar tooth,Lower third molar tooth
upper_gingiva|Жоғарғы қызылиек|gingiva superior|d9847f|Қызылиек тіс мойнын қоршап, сүйекті қорғайды.|Gingiva@up
lower_gingiva|Төменгі қызылиек|gingiva inferior|d9847f|Төменгі қызылиек төменгі жақпен бірге қозғалады.|Gingiva@low
maxilla|Жоғарғы жақ|maxilla|e6d0a2|Жоғарғы тістердің түбірі осы сүйектің ұяларында отырады.|Maxilla
mandible|Төменгі жақ|mandibula|ead6ac|Төменгі тістердің түбірі төменгі жақтың ұяларында отырады.|Mandible
'''),
'chewing': dict(kk='Шайнау бұлшықеттері', ru='Жевательные мышцы', la='musculi masticatorii', en='muscles of mastication', syn='шайнау еті,мимикалық бұлшықет,самай бұлшықеті,қанат тәрізді бұлшықет,масетер,төменгі жақ буыны,жақ буыны,самай-төменгі жақ буыны,шайнау,жақ қозғалысы,жақ буыны қалай қозғалады', size='', about='Шайнау және ым бұлшықеттері, бассүйек пен төменгі жақ.', view=(-1,.05,.55), parts='''
masseter|Меншікті шайнау бұлшықеті|musculus masseter|a8433b|Меншікті шайнау бұлшықеті төменгі жақты көтереді, ең күшті жақ бұлшықеті.|*part of masseter
temporalis|Самай бұлшықеті|musculus temporalis|b14c42|Самай бұлшықеті жақты көтеріп, артқа тартады.|Temporalis muscle
medial_pterygoid|Медиальды қанат тәрізді бұлшықет|musculus pterygoideus medialis|983a38|Медиальды қанат тәрізді бұлшықет жақты ішкі жағынан көтереді.|Medial pterygoid muscle
lateral_pterygoid|Латеральды қанат тәрізді бұлшықет|musculus pterygoideus lateralis|bb5b4c|Латеральды қанат тәрізді бұлшықет жақты алға жылжытып, ауызды ашуға көмектеседі.|*lateral pterygoid muscle
buccinator|Ұрт бұлшықеті|musculus buccinator|c0665a|Ұрт бұлшықеті асты тістің астына итеріп отырады.|Bucinator
orbicularis|Ауыздың айналма бұлшықеті|musculus orbicularis oris|c46a60|Ауыздың айналма бұлшықеті ерінді жұмады.|Orbicularis oris muscle
mimic|Ым бұлшықеттері|musculi faciei|b9584e|Ым бұлшықеттері теріге бекиді, олар бет жүйкесіне бағынады.|Depressor*,Levator labii*,Levator anguli*,Levator nasolabialis,Mentalis muscle,Risorius*,Zygomaticus*,Nasalis*,Procerus*,Frontalis*,*orbicularis oculi*,Corrugator*
suprahyoid|Тіл асты сүйегінен жоғарғы бұлшықеттер|musculi suprahyoidei|a34a40|Бұл бұлшықеттер төменгі жақты түсіріп, ауызды ашады.|*digastric*,Geniohyoid muscle,Mylohyoid*,Stylohyoid*
skull|Бассүйек|cranium|e3d0a6|Шайнау бұлшықеттері бассүйектен басталады.|Frontal bone,Parietal bone,Occipital bone,Temporal bone,Sphenoid bone,Zygomatic bone,Maxilla,Nasal bone,Ethmoid bone,Hyoid bone,Palatine bone,Lacrimal bone
mandible|Төменгі жақ|mandibula|efdcb2|Барлық шайнау бұлшықеті төменгі жаққа бекиді.|Mandible
upper_teeth|Жоғарғы тістер|dentes superiores|f7f2e4|Жоғарғы тістер жоғарғы жақтың ұяларында отырады.|Upper medial incisor,Upper lateral incisor,Upper canine,Upper first premolar,Upper second premolar,Upper first molar tooth,Upper second molar tooth,Upper third molar tooth
lower_teeth|Төменгі тістер|dentes inferiores|f7f2e4|Төменгі тістер төменгі жақпен бірге қозғалады.|Lower medial incisor,Lower lateral incisor,Lower canine,Lower first premolar,Lower second premolar,Lower first molar tooth,Lower second molar tooth,Lower third molar tooth
'''),
'mouth': dict(kk='Ауыз қуысы мен сілекей бездері', ru='Полость рта и слюнные железы', la='cavitas oris', en='oral cavity', syn='ауыз қуысы,тіл,таңдай,бадамша без,сілекей безі,шықшыт безі,жұтқыншақ', size='', about='Тіл, таңдай, бадамша бездер, үш жұп сілекей безі, тістер мен төменгі жақ.', view=(-.8,.15,1), parts='''
tongue|Тіл|lingua|c9655f|Тіл – бұлшықетті мүше, үстінде дәм бүршіктері бар.|Tongue
genioglossus|Тіл бұлшықеттері|musculi linguae|a8463e|Бұл бұлшықеттер тілді қозғайды, оларды тіл асты жүйкесі басқарады.|Genioglossus muscle,Hyoglossus muscle,Styloglossus*
soft_palate|Жұмсақ таңдай мен тілшік|palatum molle et uvula|d98a84|Жұмсақ таңдай жұтқанда мұрын жолын жабады.|Soft palate,Uvula of palate
tonsil|Таңдай бадамша безі|tonsilla palatina|e0705a|Бадамша без ауыздан кірген микробты бірінші қарсы алады.|Palatine tonsil
parotid|Шықшыт безі|glandula parotidea|e6b676|Шықшыт безі – ең ірі сілекей безі, оның түтігі жоғарғы екінші азудың тұсында ашылады.|Parotid gland,Parotid duct
submandibular|Жақ асты безі|glandula submandibularis|dba465|Жақ асты безі тыныш кезде сілекейдің көбін береді.|Submandibular gland,Submandibular duct
sublingual|Тіл асты безі|glandula sublingualis|cf9350|Тіл асты безі – үшеуінің ең кішісі, қою сілекей шығарады.|Sublingual gland
gingiva|Қызылиек|gingiva|dd8a86|Қызылиек тіс мойнын қоршайды.|Gingiva
upper_teeth|Жоғарғы тістер|dentes superiores|f7f2e4|Жоғарғы тістер жоғарғы жақтың ұяларында отырады.|Upper medial incisor,Upper lateral incisor,Upper canine,Upper first premolar,Upper second premolar,Upper first molar tooth,Upper second molar tooth,Upper third molar tooth
lower_teeth|Төменгі тістер|dentes inferiores|f7f2e4|Төменгі тістер төменгі жақпен бірге қозғалады.|Lower medial incisor,Lower lateral incisor,Lower canine,Lower first premolar,Lower second premolar,Lower first molar tooth,Lower second molar tooth,Lower third molar tooth
mandible|Төменгі жақ|mandibula|e9d5aa|Төменгі жақ тіл мен ауыз түбіне тірек болады.|Mandible
hyoid|Тіл асты сүйегі|os hyoideum|dcc090|Тіл бұлшықеттері осы сүйекке бекиді.|Hyoid bone
epiglottis|Көмей қақпашығы|epiglottis|e4d6b4|Көмей қақпашығы жұтқанда тыныс жолын жабады.|Epiglottis
'''),
'jaw_nerves': dict(kk='Жақтың жүйкелері мен тамырлары', ru='Нервы и сосуды челюстей', la='nervi et vasa maxillae et mandibulae', en='nerves and vessels of the jaws', syn='үшкіл жүйке,төменгі альвеола жүйкесі,тіл жүйкесі,иек жүйкесі,анестезия,жақ артериясы,бет артериясы,бет жүйкесі,ұйқы артериясы', size='', about='Үшкіл жүйке тармақтары, бет жүйкесі, сыртқы ұйқы артериясы тармақтары мен веналар.', view=(-1,.05,.55), parts='''
ophthalmic|Көз жүйкесі|nervus ophthalmicus|f2d25a|Көз жүйкесі – үшкіл жүйкенің бірінші тармағы, маңдайды сездіреді.|Ophthalmic nerve
maxillary|Жоғарғы жақ жүйкесі|nervus maxillaris|f0b93a|Жоғарғы жақ жүйкесі жоғарғы тістерді сездіреді.|Maxillary nerve,Infra-orbital nerve*,*uperior alveolar nerve*
mandibular|Төменгі жақ жүйкесі|nervus mandibularis|efa02c|Төменгі жақ жүйкесі – үшкіл жүйкенің үшінші тармағы, шайнау бұлшықеттерін де басқарады.|*division of mandibular nerve,Buccal nerve,Nerve to mylohyoid muscle
inferior_alveolar|Төменгі альвеола жүйкесі|nervus alveolaris inferior|ffdf4a|Төменгі альвеола жүйкесі төменгі тістердің бәрін сездіреді. Төменгі жақтың анестезиясы осыған бағытталады.|Inferior alveolar nerve
mental|Иек жүйкесі|nervus mentalis|ffe98a|Иек жүйкесі төменгі ерін мен иекті сездіреді.|Mental nerve
lingual|Тіл жүйкесі|nervus lingualis|e8c06a|Тіл жүйкесі тілдің алдыңғы бөлігін сездіреді.|Lingual nerve,Chorda tympani
trigeminal|Үшкіл жүйке діңі|nervus trigeminus|f6c840|Үшкіл жүйке – бет пен тістің басты сезім жүйкесі.|Trigeminal nerve (V),*root of trigeminal nerve
facial_nerve|Бет жүйкесі|nervus facialis|c9d86a|Бет жүйкесі ым бұлшықеттерін қозғайды.|Facial nerve (VII)
carotid|Сыртқы ұйқы артериясы|arteria carotis externa|c22d28|Сыртқы ұйқы артериясы бет пен жақты қанмен қамтамасыз етеді.|External carotid artery,Left common carotid artery,Right common carotid artery,Internal carotid artery
maxillary_artery|Жақ артериясы|arteria maxillaris|e0463a|Жақ артериясы екі жақтың тістерін қоректендіреді.|Maxillary artery,Inferior alveolar artery,Infra-orbital artery,Posterior superior alveolar artery,Descending palatine artery,Greater palatine artery,Buccal artery,Mental branch of inferior alveolar artery
facial_artery|Бет артериясы|arteria facialis|d13a35|Бет артериясы төменгі жақ жиегінен иіліп бетке шығады, пульсі осы жерде сезіледі.|Facial artery,Angular artery,*labial artery
veins|Бет веналары|venae faciei|42569a|Бет веналары ми қойнауларымен байланысады, сондықтан беттегі іріңді сығуға болмайды.|Facial vein,Angular vein,Internal jugular vein,Retromandibular vein,Common facial vein,Maxillary veins
mandible|Төменгі жақ|mandibula|eadab2|Төменгі альвеола жүйкесі төменгі жақтың өзегінде жүреді.|Mandible
skull|Бассүйек|cranium|e0cea4|Жүйкелер бассүйектің тесіктерінен шығады.|Frontal bone,Parietal bone,Occipital bone,Temporal bone,Sphenoid bone,Zygomatic bone,Maxilla,Nasal bone,Ethmoid bone,Palatine bone,Lacrimal bone
upper_teeth|Жоғарғы тістер|dentes superiores|f7f2e4|Жоғарғы тістер жоғарғы жақтың ұяларында отырады.|Upper medial incisor,Upper lateral incisor,Upper canine,Upper first premolar,Upper second premolar,Upper first molar tooth,Upper second molar tooth,Upper third molar tooth
lower_teeth|Төменгі тістер|dentes inferiores|f7f2e4|Төменгі тістер төменгі жақпен бірге қозғалады.|Lower medial incisor,Lower lateral incisor,Lower canine,Lower first premolar,Lower second premolar,Lower first molar tooth,Lower second molar tooth,Lower third molar tooth
'''),
'eye': dict(kk='Көз', ru='Глаз', la='oculus', en='eye', syn='көз алмасы,торқабық,көзбұршақ,қарашық,көз жүйкесі,көру', size='диаметрі шамамен 24 мм', about='Көз алмасының қабаттары, көзбұршақ, көру жүйкесі және көзді қозғайтын бұлшықеттер.', side='l', view=(.9,.15,.9), parts='''
cornea|Мөлдір қабық|cornea|bcdbe6|Мөлдір қабық жарықты бірінші болып сындырады.|Cornea,Anterior chamber of eyeball
iris|Нұрлы қабық|iris|5c7d9a|Нұрлы қабық қарашықты тарылтып не кеңейтіп, жарықтың мөлшерін реттейді.|Iris,Ciliary body*
lens|Көзбұршақ|lens|dfeaf0|Көзбұршақ суретті торқабыққа дәл түсіреді.|Lens,Suspensory ligament of eyeball
sclera|Ақ қабық|sclera|f2efe8|Ақ қабық көзді қорғап, пішінін ұстайды.|Sclera
retina|Торқабық|retina|d98a5e|Торқабықта жарықты сезетін жасушалар бар.|Retina
optic|Көру жүйкесі|nervus opticus|f0d27a|Көру жүйкесі сигналды миға жеткізеді.|Optic nerve (II)
muscles|Көз бұлшықеттері|musculi bulbi|b0483f|Алты бұлшықет көзді барлық жаққа бұрады.|Superior rectus muscle,Inferior rectus muscle,Medial rectus muscle,Lateral rectus muscle,Superior oblique muscle,Inferior oblique muscle
lacrimal|Көз жасы безі|glandula lacrimalis|e0b27a|Көз жасы безі көзді ылғалдап, жуады.|Lacrimal gland,Lacrimal sac,Nasolacrimal duct,Lacrimal canaliculus
'''),
'ear': dict(kk='Ортаңғы және ішкі құлақ', ru='Среднее и внутреннее ухо', la='auris media et interna', en='middle and inner ear', syn='құлақ,дабыл жарғағы,ұлу,балғашық,төс,үзеңгі,есту,тепе-теңдік', size='есту сүйекшелерінің ұзындығы бірнеше миллиметр', about='Дабыл жарғағы, үш есту сүйекшесі, ұлу, кіреберіс және есту жүйкесі.', side='r', view=(-.5,.2,1), parts='''
drum|Дабыл жарғағы|membrana tympanica|e6c3b0|Дабыл жарғағы дыбыстан дірілдейді.|Tympanic membrane
malleus|Балғашық|malleus|ead9b4|Балғашық дабыл жарғағына жабысып, дірілін қабылдайды.|Malleus
incus|Төс|incus|dfc894|Төс дірілді балғашықтан үзеңгіге береді.|Incus
stapes|Үзеңгі|stapes|f0e2c2|Үзеңгі – адамдағы ең кішкентай сүйек.|Stapes
cochlea|Ұлу|cochlea|c79ad0|Ұлудың ішінде дыбысты жүйке сигналына айналдыратын жасушалар бар.|Cochlea
vestibule|Кіреберіс пен жартылай шеңбер өзектер|vestibulum|9ab4dc|Бұл бөлік тепе-теңдікті сезеді.|Vestibule,*emicircular*
nerve|Кіреберіс-ұлу жүйкесі|nervus vestibulocochlearis|f0d060|Бұл жүйке есту мен тепе-теңдік сигналын миға апарады.|Vestibulocochlear nerve (VIII),Cochlear nerve,Vestibular nerve
'''),
'skeleton': dict(kk='Қаңқа', ru='Скелет', la='skeleton', en='skeleton', syn='сүйектер,омыртқа,қабырға,жамбас,ортан жілік,тоқпан жілік', size='ересек адамда 200-ден астам сүйек', about='Адам қаңқасының барлық бөлігі.', view=(-.25,.02,1), parts='''
skull|Бассүйек|cranium|e6d5ad|Бассүйек миды қорғайды.|Frontal bone,Parietal bone,Occipital bone,Temporal bone,Sphenoid bone,Zygomatic bone,Maxilla,Nasal bone,Ethmoid bone,Lacrimal bone,*molar tooth,*premolar,*canine,*incisor
mandible|Төменгі жақ|mandibula|f0deb4|Төменгі жақ – бассүйектің қозғалатын сүйегі.|Mandible
cervical|Мойын омыртқалары|vertebrae cervicales|d9b98a|Мойында жеті омыртқа бар.|Atlas (C1),Axis (C2),Vertebra C*
thoracic|Кеуде омыртқалары|vertebrae thoracicae|cfa974|Кеудеде он екі омыртқа бар, оларға қабырғалар бекиді.|Vertebra T*
lumbar|Бел омыртқалары|vertebrae lumbales|c59a62|Белде бес ірі омыртқа бар.|Vertebra L*
sacrum|Сегізкөз бен құйымшақ|os sacrum et coccygis|b98d58|Сегізкөз бес омыртқаның бірігуінен пайда болады.|Sacrum,Coccyx
cartilage|Қабырға шеміршегі|cartilagines costales|c9d6d8|Шеміршек қабырғаны төспен серпімді байланыстырады.|Costal cartilage*
ribs|Қабырғалар|costae|e3cd9e|Он екі жұп қабырға жүрек пен өкпені қорғайды.|*rib
sternum|Төс сүйек|sternum|dcc18e|Төс сүйек кеуденің алдында тұр.|Body of sternum,Manubrium of sternum,Xiphoid process
girdle|Бұғана мен жауырын|clavicula et scapula|d8bb86|Бұғана мен жауырын қолды денеге жалғайды.|Clavicle,Scapula
humerus|Тоқпан жілік|humerus|e6d0a0|Тоқпан жілік – қолдың ең ұзын сүйегі.|Humerus
forearm|Кәрі жілік пен шынтақ жілік|radius et ulna|dcc290|Білекте екі сүйек бар.|Radius,Ulna
hand|Қол басы сүйектері|ossa manus|e9d6aa|Қол басында жиырма жеті сүйек бар.|*of hand,*metacarpal bone,Capitate bone,Hamate bone,Lunate bone,Pisiform bone,Scaphoid bone,Trapezium*,Trapezoid*,Triquetrum*
hip|Жамбас сүйегі|os coxae|d2b27c|Жамбас сүйегі дене салмағын аяққа береді.|Hip bone
femur|Ортан жілік|femur|e6cf9e|Ортан жілік – денедегі ең ұзын сүйек.|Femur,Patella
leg|Асықты және шыбық жілік|tibia et fibula|dcc08c|Балтырда екі сүйек бар, салмақты асықты жілік көтереді.|Tibia,Fibula
foot|Аяқ басы сүйектері|ossa pedis|e8d4a6|Аяқ басының сүйектері серіппе сияқты күмбез құрайды.|*of foot,*metatarsal bone,Calcaneus,Cuboid bone,*cuneiform bone,Navicular bone,Talus
'''),
'immune_organs': dict(kk='Иммундық және лимфа ағзалары', ru='Лимфоидные органы', la='systema lymphoideum', en='lymphoid organs', syn='лимфа түйіні,көкбауыр,тимус,айырша без,иммундық жүйе ағзалары', size='', about='Айырша без, көкбауыр, бадамша бездер және дененің лимфа түйіндері.', view=(-.2,.03,1), parts='''
thymus|Айырша без|thymus|e39a7a|Айырша безде Т-лимфоциттер пісіп жетіледі.|*lobe of thymus
spleen|Көкбауыр|splen|7c3148|Көкбауыр қанды сүзіп, ескі эритроциттерді бұзады.|Spleen
tonsil|Бадамша без|tonsilla palatina|e0705a|Бадамша без жұтқыншақта микробты ұстайды.|Palatine tonsil
head_nodes|Бас пен мойын лимфа түйіндері|nodi lymphoidei capitis et colli|9cc46a|Тіс қабынғанда осы түйіндер, әсіресе жақ астындағылары, ісінеді.|Submandibular nodes,Submental nodes,*jugular node*,*cervical nodes,*parotid nodes,Mandibular node,Mastoid nodes,Occipital nodes,Pre-auricular nodes,Infra-auricular nodes,Retropharyngeal nodes,Supraclavicular nodes,Bucinator node,Jugulodigastric node
axillary|Қолтық түйіндері|nodi axillares|8bb85c|Қолтық түйіндері қол мен кеудеден келген лимфаны сүзеді.|*axillary nodes,Interpectoral nodes,Infraclavicular nodes,Brachial nodes,Cubital nodes
chest|Кеуде түйіндері|nodi thoracis|7fae54|Кеуде түйіндері өкпеден келген лимфаны тазартады.|*tracheobronchial nodes,Paratracheal thoracic nodes,Intrapulmonary nodes,Parasternal nodes,Intercostal nodes,Juxta-oesophageal nodes,Prevertebral nodes,Brachiocephalic nodes
belly|Іш қуысы түйіндері|nodi abdominis|73a34c|Іш қуысы түйіндері ішектен келген лимфаны сүзеді.|*mesenteric nodes,Coeliac nodes,*aortic nodes,*colic nodes,*gastric nodes,*lumbar nodes,*caval nodes,Appendicular nodes,Ileocolic nodes,*pancreatic nodes,Precaecal nodes,Retrocaecal nodes,Sigmoid nodes,Pararectal nodes,Splenic nodes,*iliac nodes
groin|Шап түйіндері|nodi inguinales|68984a|Шап түйіндері аяқтан келген лимфаны сүзеді.|*inguinal nod*,*popliteal nodes
skeleton|Қаңқа|skeleton|ddd2b8|Сүйектің қызыл кемігінде барлық қан жасушасы түзіледі.|Frontal bone,Parietal bone,Occipital bone,Temporal bone,Sphenoid bone,Zygomatic bone,Maxilla,Nasal bone,Mandible,Atlas (C1),Axis (C2),Vertebra*,Sacrum,*rib,Costal cartilage*,Body of sternum,Manubrium of sternum,Clavicle,Scapula,Humerus,Hip bone,Femur
'''),
'endocrine': dict(kk='Ішкі секреция бездері', ru='Эндокринные железы', la='glandulae endocrinae', en='endocrine glands', syn='гормон,гипофиз,қалқанша без,ұйқы безі,бүйрек үсті безі,эпифиз,инсулин безі', size='', about='Гормон шығаратын бездердің денедегі орны.', view=(-.2,.03,1), parts='''
pituitary|Гипофиз|hypophysis|f0a03a|Гипофиз – басқа бездерді басқаратын без, мидың астында тұр.|Adenohypophysis,Neurohypophysis
pineal|Эпифиз|glandula pinealis|d98adf|Эпифиз мелатонин шығарып, ұйқыны реттейді.|Pineal gland
thyroid|Қалқанша без|glandula thyroidea|d0504a|Қалқанша без тироксин шығарып, зат алмасу жылдамдығын реттейді.|Thyroid gland
adrenal|Бүйрек үсті безі|glandula suprarenalis|f2b13a|Бүйрек үсті безі адреналин мен кортизол шығарады.|Suprarenal gland
pancreas|Ұйқы безі|pancreas|e6b85e|Ұйқы безі инсулин мен глюкагон шығарып, қандағы қантты реттейді.|Pancreas
testis|Аталық без|testis|d9a48c|Аталық без тестостерон шығарады.|Testis
brain|Ми|encephalon|d8b0a6|Гипофизді мидағы гипоталамус басқарады.|*gyrus*,*lobule,Pons,Medulla oblongata,Midbrain,Hypothalamus
kidney|Бүйрек|ren|8c4038|Бүйрек үсті безі бүйректің төбесінде отырады.|Kidney
skeleton|Қаңқа|skeleton|ddd2b8|Қаңқа бездердің орнын көрсету үшін тұр.|Mandible,Maxilla,Zygomatic bone,Occipital bone,Temporal bone,Atlas (C1),Axis (C2),Vertebra*,Sacrum,*rib,Costal cartilage*,Body of sternum,Manubrium of sternum,Clavicle,Hip bone
'''),
}
GHOST = {'immune_organs': ['skeleton'], 'endocrine': ['skeleton', 'brain'], 'jaw_nerves': ['skull', 'mandible'], 'lungs': [], 'mouth': ['mandible'], 'dentition': [], 'kidneys': []}
def rows(k):
    for l in SETS[k]['parts'].strip().split('\n'):
        a = l.split('|'); yield dict(id=a[0], kk=a[1], la=a[2], color=a[3], about=a[4], src=a[5].split(','))
