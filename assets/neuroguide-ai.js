/* Museum-owned historical reference: curated retrieval, no user data or network requests.
   Facts are stored with links to museums, archives and official honours institutions. */
function createMuseumHistoryGuide(){
  const sources={
    egypt:["Музей Квинсленда — «Золото почёта» Древнего Египта","https://www.museum.qld.gov.au/kurilpa/discovering-ancient-egypt-self-guided-tours/auslan-tour/04-cast-of-relief-from-the-tomb-of-horemheb"],
    roman:["English Heritage — знаки отличия римских воинов","https://production.english-heritage.org.uk/visit/inspire-me/life-as-a-roman-soldier-in-britain/"],
    romanMuseum:["Метрополитен-музей — римские фалеры","https://www.metmuseum.org/art/collection/search/256217"],
    medieval:["Музей Почётного легиона — история орденов","https://www.legiondhonneur.fr/en/le-musee/collections"],
    finland:["Официальные ордена Финляндии — история и знаки орденов","https://ritarikunnat.fi/wp-content/uploads/2021/03/guide_to_the_orders_and_decorations.pdf"],
    france:["Большая канцелярия Почётного легиона — история и принципы","https://www.legiondhonneur.fr/en/les-decorations/les-decorations-francaises/la-legion-dhonneur/founding-principles-and-history"],
    franceSystem:["Большая канцелярия Почётного легиона — национальная система","https://www.legiondhonneur.fr/en/decorations/french-orders-and-decorations/national-system"],
    britain:["Кабинет министров Великобритании — история наградной системы","https://honours.cabinetoffice.gov.uk/about/history/"],
    britainNom:["Кабинет министров Великобритании — назначение почётных наград","https://honours.cabinetoffice.gov.uk/about/"],
    empire:["Музеи Московского Кремля — первые российские ордена","https://for-school.kreml.ru/badges"],
    peter:["Государственный исторический музей — учреждение первого российского ордена","https://nav.shm.ru/exhibits/3404/"],
    soviet:["Государственный исторический музей — первые награды советской власти","https://tula.shm.ru/event/lekciya-pervye-nagrady-sovetskoj-vlasti/"],
    redBanner:["Президентская библиотека — учреждение ордена Красного Знамени","https://www.prlib.ru/history/619544"],
    labour:["Президентская библиотека — архив статута ордена Трудового Красного Знамени","https://www.prlib.ru/item/1788299"],
    russia:["Минюст России — указ от 07.09.2010 № 1099 о наградной системе","https://minjust.gov.ru/ru/documents/7992/"],
    russiaDetail:["Текст указа № 1099: положения, статуты и описания","https://www.consultant.ru/document/cons_doc_LAW_104589/"],
    poland:["Президент Республики Польша — орден Белого Орла","https://www.prezydent.pl/prezydent/kompetencje/ordery-i-odznaczenia/ordery/order-orla-bialego"],
    japan:["Кабинет министров Японии — история государственных орденов","https://www8.cao.go.jp/shokun/en/types-of-decorations.html"],
    japanDesign:["Кабинет министров Японии — Орден Восходящего солнца","https://www8.cao.go.jp/shokun/en/orders-of-the-rising-sun.html"],
    canada:["Правительство Канады — возникновение национальной наградной системы","https://www.canada.ca/en/immigration-refugees-citizenship/corporate/publications-manuals/discover-canada/read-online/canadian-symbols.html"],
    canadaDesign:["Генерал-губернатор Канады — степени и символика ордена Канады","https://www.gg.ca/en/honours/canadian-honours/order-canada/levels-and-insignia"],
    canadaMerit:["Правительство Канады — кавалер ордена Канады","https://www.canada.ca/en/department-national-defence/services/medals/medals-chart-index/member-order-canada-cm.html"],
    georgeHistory:["Президентская библиотека — история ордена Святого Георгия","https://www.prlib.ru/news/2011462"],
    georgeColours:["Президентская академия — история и трактовки цветов Георгиевской ленты","https://spb.ranepa.ru/news/georgievskaya-lenta-istoriya-skvoz-veka/"],
    georgeContinuity:["Президентская библиотека — выставка Государственного Эрмитажа к 250-летию ордена Святого Георгия","https://www.prlib.ru/events/1282986"]
  };
  const make=(title,text,detail,refs,more)=>({title,text,detail,refs,more});
  const kb={
    origins:make("Кто и зачем придумал награды?",
      "У наград нет одного известного изобретателя. Обычай выделять людей за заслуги возник в разных обществах ещё в древности. Правители и военачальники использовали почётные дары и знаки отличия, чтобы признать вклад человека, показать его заслуги окружающим и поощрять служение обществу или государству. В Древнем Египте фараоны вручали золотые украшения как знак почёта. У римлян существовали фалеры — почётные медальоны, которые воины могли носить на доспехах. Современные государственные ордена и медали сложились значительно позднее.",
      "Важно различать древний обычай награждать и современную наградную систему. Египетские и римские знаки не были современными орденами. В Европе средневековые рыцарские объединения использовали собственные знаки принадлежности, а позднее появились государственные ордена за заслуги и медали со специально установленными правилами. Поэтому одну дату появления всех наград назвать нельзя.",
      ["egypt","roman","medieval","finland"],["antique","medieval","timeline","purpose"]),
    purpose:make("Зачем нужны награды?",
      "Награда делает заслуги человека заметными и официально признанными. Она может выражать благодарность за мужество, работу, научное открытие, помощь другим, культурные достижения или длительное служение. Наградные системы также сохраняют историческую память. В разных государствах менялись цели награждения и круг людей, которых могли отметить.",
      "Почётный знак сам по себе не доказывает превосходство человека над другими: важно понимать, какие именно заслуги отмечены, кем и по каким правилам. Например, французский Почётный легион задуман как награда за вклад в жизнь страны, а британская система отмечает в том числе благотворительность и работу на благо общества.",
      ["france","britainNom","russiaDetail"],["origins","civil","rules"]),
    antique:make("Награды в древности",
      "В Древнем Египте существовало «золото почёта»: украшения, которыми фараон отмечал заслуги. Музейные рельефы показывают такие церемонии. В Древнем Риме в числе воинских отличий были фалеры — особые медальоны, носившиеся на доспехах. Эти примеры показывают, что почётные знаки возникли задолго до современной системы орденов и медалей.",
      "Египетские источники упоминают награждение золотом уже во времена XVIII династии. Римские фалеры сохранились в музейных коллекциях, включая небольшие стеклянные медальоны с изображениями членов императорской семьи. Их форма и назначение отличаются от знакомых нам наград на лентах.",
      ["egypt","roman","romanMuseum"],["egypt","rome","medieval"]),
    egypt:make("Награды Древнего Египта",
      "Фараоны могли дарить отличившимся людям особые золотые украшения, известные как «золото почёта». Это были, например, ожерелья и браслеты. Рельеф из гробницы Хоремхеба показывает наградную церемонию. Такая награда выражала признание со стороны царя и обозначала высокий статус получателя.",
      "Музей Квинсленда отмечает, что раннее письменное свидетельство этой традиции относится к XVIII династии и связано с награждением за храбрость. Это один из известных примеров древнего награждения, но не доказательство того, что все награды мира были изобретены в Египте.",
      ["egypt"],["antique","rome","origins"]),
    rome:make("Награды Древнего Рима",
      "В римской армии существовали почётные отличия, в том числе фалеры. Это декоративные медальоны, которые носили на доспехах. Их наличие позволяло окружающим видеть отличия и статус воина. Музейные находки свидетельствуют о разных формах этих украшений, в том числе медальонах с портретами императорской семьи.",
      "Не следует называть фалеру орденом в современном смысле. Римские знаки отличия были частью своей исторической системы поощрений и воинского статуса. В коллекции Метрополитен-музея описаны медальоны, которые раздавали солдатам императорской армии.",
      ["roman","romanMuseum"],["antique","medieval","symbols"]),
    medieval:make("От рыцарских орденов к наградам",
      "В Средневековье рыцарские и религиозно-рыцарские ордены были объединениями людей. Кресты и другие знаки на одежде первоначально могли обозначать принадлежность к такому сообществу. Позднее монархи учреждали собственные ордена; в дальнейшем многие ордена стали знаками официально признанных заслуг. Поэтому слово «орден» обозначало и организацию, и связанную с ней награду.",
      "Современные ордена заслуг унаследовали отдельные элементы прежних традиций — названия степеней, знаки, звёзды и кресты. Однако исторические правила и смысл каждого ордена различаются. Музей Почётного легиона прослеживает эту эволюцию от средневекового рыцарства до национальных орденов XX века.",
      ["medieval","finland","britain"],["timeline","france","degrees"]),
    timeline:make("Как развивалась история наград",
      "Древность: почётные дары и знаки, например египетское золото почёта и римские фалеры. Средневековье: знаки принадлежности к рыцарским орденам. Новое время: монархи учреждают ордена за службу и заслуги; в России первым стал орден Андрея Первозванного. XIX–XX века: многие страны создают или перестраивают национальные системы и расширяют признание гражданских заслуг. Сегодня награды регулируются национальными правилами и отмечают самые разные виды вклада.",
      "Например, во Франции в 1802 году был учреждён Почётный легион, в Японии в 1875 году — орден Восходящего солнца, а в Канаде в 1967 году — орден Канады. Это не единая всемирная последовательность: каждый народ и государство развивали собственные традиции.",
      ["egypt","roman","medieval","empire","france","japan","canada"],["origins","russia","world"]),
    world:make("Как устроены награды в разных странах",
      "Единой всемирной наградной системы нет. Во Франции существует Почётный легион (1802); британские ордена имеют многовековую историю; в Польше орден Белого Орла учреждён в 1705 году. Япония начала современную систему с ордена Восходящего солнца в 1875 году. Канада развивает собственную национальную систему с 1967 года. Каждая страна устанавливает собственные критерии, степени и порядок вручения.",
      "Сравнивать ордена разных государств только по названию или форме нельзя. Необходимо смотреть на их правовой статус, назначение и исторический контекст. Спросите о конкретной стране — расскажу подробнее.",
      ["france","britain","poland","japan","canada"],["france","britain","poland","japan","canada"]),
    russia:make("История наград в России",
      "В России первые ордена появились при Петре I на рубеже XVII–XVIII веков. В принятой музеями датировке, в 1698 году был учреждён орден Андрея Первозванного. После революции в 1917 году императорская наградная система была отменена, а в 1918 году появилась первая награда нового типа — орден Красного Знамени РСФСР. Современная Российская Федерация имеет собственную систему государственных наград, в которой существуют ордена, медали, почётные звания и другие знаки отличия.",
      "Пётр I положил начало российской орденской системе, а три эпохи нашего музея позволяют увидеть, как менялись основания награждения и символика. Императорские ордена отражали монархические традиции, советские знаки — институты и символы советского государства. Современные российские награды имеют собственные статуты и положения, закреплённые нормативными актами.",
      ["empire","soviet","redBanner","russiaDetail"],["empire","ussr","rf"]),
    empire:make("Наградная система Российской империи",
      "Первые российские ордена относятся к преобразованиям Петра I. Музеи Московского Кремля датируют учреждение ордена Святого Андрея Первозванного 1698 годом. Правители использовали ордена для признания государственной, дипломатической и военной службы. Позднее появились другие императорские ордена, каждый со своими правилами, символикой и кругом награждаемых.",
      "В проекте устава Андреевского ордена начала XVIII века объяснялась цель награждения: признание заслуг, верности и храбрости и поощрение достойной службы. Знаки этого ордена включали крест, звезду и голубую ленту. История нашего императорского зала начинается именно с него.",
      ["empire","peter"],["russia","ussr","symbols"]),
    ussr:make("Как возникла советская наградная система",
      "В 1917 году прежнюю императорскую наградную систему отменили. Уже 16 сентября 1918 года ВЦИК учредил орден Красного Знамени РСФСР — первый орден советской России. Награждение строилось на новых государственных принципах и символике. Позднее создавались как воинские, так и трудовые награды; в архиве сохранились материалы 1928 года о статуте ордена Трудового Красного Знамени СССР.",
      "Советская система не сводилась к военным наградам. Орденами и медалями отмечали заслуги в труде и других сферах. Изменение дизайна тоже важно: символы нового государства заменяли прежние монархические знаки.",
      ["soviet","redBanner","labour"],["russia","rf","civil"]),
    rf:make("Государственные награды современной России",
      "Российская Федерация имеет собственную систему орденов, медалей, знаков отличия и почётных званий. Указ Президента от 7 сентября 2010 года № 1099 систематизировал многие правила награждения. По каждому виду награды предусмотрены отдельные статуты или положения, описания и порядок ношения.",
      "Для конкретной награды нужно проверять действующую редакцию её статута: условия, порядок представления и ношения могут меняться. Государственные награды следует отличать от ведомственных, общественных и памятных знаков, у которых могут быть другие правила.",
      ["russia","russiaDetail"],["russia","rules","wear"]),
    france:make("Наградная система Франции",
      "19 мая 1802 года по инициативе первого консула Наполеона Бонапарта был учреждён орден Почётного легиона. Он предназначался для признания отличившихся в служении стране, в том числе военных и гражданских лиц. Это важный этап развития современных орденов заслуг. В 1963 году был учреждён Национальный орден Заслуг, дополнивший французскую систему.",
      "Инициатором создания Почётного легиона был Наполеон Бонапарт. Французская модель вдохновила наградные системы других стран. Почётный легион — не просто украшение, а институционально оформленная награда с установленными условиями и степенями. Его история помогает понять переход от сословных рыцарских орденов к более широкому признанию заслуг.",
      ["france","franceSystem"],["world","medieval","civil"]),
    britain:make("Наградная система Великобритании",
      "Британская система выросла из многовековых рыцарских традиций. В 1917 году король Георг V учредил орден Британской империи, расширив возможности признания заслуг военного времени и вклада в общественную жизнь. Сегодня британские почётные награды отмечают в том числе работу в культуре, науке, благотворительности и местных сообществах.",
      "История британской системы показывает, как из сравнительно узкого круга рыцарских орденов постепенно развивались формы признания более широких общественных заслуг. Существуют процедуры представления кандидатов и рассмотрения их вклада.",
      ["britain","britainNom"],["world","france","civil"]),
    poland:make("Наградная система Польши",
      "Высший польский орден — орден Белого Орла, учреждённый в 1705 году. Его восстановили в 1921 году, а вручение в современной Польше возобновилось после принятия закона об орденах и знаках отличия 1992 года. Его присуждают за выдающиеся гражданские и военные заслуги; он не делится на классы.",
      "Белый Орёл связан с историей польской государственности. История его учреждения, восстановления и нынешнего статуса показывает, почему важно учитывать эпоху при изучении одной и той же награды.",
      ["poland"],["world","degrees","russia"]),
    japan:make("Наградная система Японии",
      "В 1875 году, в эпоху Мэйдзи, правительство Японии учредило орден Восходящего солнца, положив начало современной национальной наградной системе. В 1876 году появился орден Хризантемы, позднее — другие ордена. В оформлении Восходящего солнца использованы расходящиеся солнечные лучи и элементы растения павловнии.",
      "Начало системы было закреплено правительственным указом № 54 в апреле 1875 года, в эпоху Мэйдзи. Японский пример показывает, как государственная система наград может сочетать современные институты и традиционную национальную символику. Официальный каталог Кабинета министров Японии позволяет сравнить знаки и степени орденов.",
      ["japan","japanDesign"],["world","symbols","degrees"]),
    canada:make("Наградная система Канады",
      "Канада долгое время пользовалась британской системой. В 1967 году, к столетию Канадской конфедерации, появился орден Канады — основа собственной системы наград. Он отмечает выдающиеся достижения и служение стране и обществу.",
      "Орден Канады имеет три уровня: Companion, Officer и Member. Его знак выполнен в форме стилизованной снежинки с кленовым листом. Эта символика отражает национальный и культурный контекст награды.",
      ["canada","canadaMerit","canadaDesign"],["world","symbols","civil"]),
    georgeRibbon:make("Почему у Георгиевской ленты такие цвета?",
      "Георгиевская лента появилась вместе с орденом Святого Георгия, учреждённым Екатериной II в 1769 году. Изначально в статуте были названы три чёрные и две жёлтые полосы; в 1913 году в описании закрепили оранжевый цвет. Есть две известные трактовки: чёрный цвет связывают с пороховым дымом, а жёлтый или оранжевый — с огнём; другая связывает сочетание с императорским гербом — чёрным двуглавым орлом на золотом поле. Первоначальный статут описывает цвета ленты, но не устанавливает их единственного символического значения.",
      "В 1769 году цвета были описаны как чёрный и жёлтый; оранжевый оттенок тоже использовали как изображение золотого цвета. Версия о дыме и огне — распространённое историческое толкование, а не официальное определение в первоначальном статуте. Эта же цветовая традиция встречается на Георгиевском кресте и медали, а позднее — на советских наградах, например ордене Славы.",
      ["georgeHistory","georgeColours","georgeContinuity"],["guardRibbon","symbols","empire"]),
    guardRibbon:make("Георгиевская и гвардейская ленты",
      "Цвета у них очень похожи, но исторический контекст различается. Георгиевская лента связана с орденом Святого Георгия Российской империи, учреждённым в 1769 году. В годы Великой Отечественной войны в СССР использовалась чёрно-оранжевая гвардейская символика; такой рисунок получили ленты ордена Славы и медали «За победу над Германией». Это преемственность цветовой традиции, но не одна и та же награда или одинаковые статуты.",
      "Советская гвардейская лента обозначала отличившиеся гвардейские части, а чёрно-оранжевые наградные ленты использовались в советской наградной системе. Исторический смысл нужно связывать с конкретной наградой и эпохой. Сходство цветов не отменяет различий между императорским Георгиевским орденом, Георгиевским крестом и советскими наградами.",
      ["georgeHistory","georgeColours","georgeContinuity"],["georgeRibbon","ussr","symbols"]),
    symbols:make("Что означает символика наград?",
      "Форма, изображения, надписи и цвета лент часто связаны с историей и ценностями государства или назначением награды. Например, у ордена Андрея Первозванного есть Андреевский крест и голубая лента; знак ордена Восходящего солнца в Японии изображает солнечные лучи, а орден Канады выполнен в виде снежинки с кленовым листом. Универсального значения всех цветов, крестов и звёзд нет.",
      "Для расшифровки символа нужно знать конкретную награду и её официальное описание. Один и тот же цвет или форма могут иметь разные значения в разных странах и исторических эпохах. Лента также помогает отличать награды и их варианты.",
      ["peter","japanDesign","canadaDesign"],["georgeRibbon","wear","degrees"]),
    rules:make("Как решают, кому вручить награду?",
      "У государственной награды обычно есть правовое или официальное основание: статут, положение либо правила соответствующей наградной системы. Они определяют, за какие заслуги награждают, кто может быть представлен, кто принимает решение и как оформляется награда. Эти процедуры различаются в разных странах.",
      "Не следует путать основания награждения с последующим вручением. Сначала заслуги могут представить к рассмотрению, затем уполномоченный орган принимает решение. Например, российские статуты и положения изложены в указе № 1099 и его изменениях; в Великобритании существует процедура номинирования людей за общественно значимые заслуги.",
      ["russiaDetail","britainNom"],["purpose","civil","wear"]),
    wear:make("Зачем существуют правила ношения?",
      "Правила ношения позволяют правильно обозначить принадлежность знака к определённой награде и её место в наградной системе. Существуют нагрудные и шейные знаки, звёзды, ленты и другие варианты. Расположение зависит от конкретного ордена, его степени, страны и эпохи, поэтому универсального правила для всех наград нет.",
      "Например, знак Андреевского ордена носили на широкой ленте, а для особо торжественных случаев использовали орденскую цепь. Современные национальные наградные системы устанавливают свой порядок, который необходимо читать в официальном положении.",
      ["peter","russiaDetail","canadaMerit"],["symbols","degrees","rules"]),
    degrees:make("Почему у орденов бывают степени?",
      "Степени — это уровни или разновидности внутри конкретного ордена. Они позволяют различать категории награждения, а знаки, размеры или способы их ношения могут отличаться. Не все ордена имеют степени: например, польский орден Белого Орла не делится на классы, тогда как орден Канады имеет три уровня.",
      "Степень нельзя автоматически сравнивать с такой же цифрой или названием в другой стране. Нужно изучать статут конкретной награды и порядок её вручения. Некоторые системы предусматривают повышение степени при дальнейшем значительном вкладе.",
      ["poland","canadaDesign","russiaDetail"],["wear","symbols","world"]),
    civil:make("Военные и гражданские награды",
      "Награды не ограничиваются военной службой. Государства могут отмечать научные, культурные, трудовые и общественные достижения, спасение людей, благотворительность и другие заслуги. Например, французский Почётный легион создан для признания военных и гражданских заслуг, а советская система имела трудовые ордена.",
      "У разных наград разные критерии. Поэтому военная или гражданская принадлежность определяется статутом, а не только изображением на знаке. Награда за общественный вклад не обязана быть ниже награды другого типа.",
      ["france","labour","britainNom","russiaDetail"],["purpose","rules","ussr"])
  };
  const normalize=s=>String(s??"").toLowerCase().replace(/ё/g,"е").replace(/[^а-яa-z0-9]+/g," ").trim().replace(/\s+/g," ");
  const countryRules=[
    [/(?:российск[а-я]* импер|царск[а-я]* росси|дореволюц|при петр[еау]|при цар[ея])/, "empire"],
    [/(?:\bссср\b|(?:^| )ссср(?: |$)|советск[а-я]* (?:росси|союз|наград|систем|власт)|в советск|в ссср)/,"ussr"],
    [/(?:современн[а-я]* росси|российск[а-я]* федерац|(?:^| )рф(?: |$)|в современной России)/i,"rf"],
    [/(?:росси[а-я]*|русск[а-я]*|на руси)/,"russia"],
    [/(?:франци[а-я]*|французск[а-я]*|наполеон)/,"france"],
    [/(?:британи[а-я]*|британск[а-я]*|англи[а-я]*|английск[а-я]*|великобритани)/,"britain"],
    [/(?:польш[а-я]*|польск[а-я]*)/,"poland"],
    [/(?:япони[а-я]*|японск[а-я]*)/,"japan"],
    [/(?:канад[а-я]*)/,"canada"],
    [/(?:древн[а-я]* егип|египт[а-я]*)/,"egypt"],
    [/(?:древн[а-я]* рим|римск[а-я]*|в риме|фалер[ыа])/, "rome"]
  ];
  const awardWord=/(?:наград|награжд|орден|медал|знаки отличия|фалер|почетн[а-я]* знак|знаки почета)/;
  const wide=/(?:(?:^| )наград(?:ы|ах|ам|ами)?(?: |$)|(?:^| )орден(?:ы|ов|ам|ами|ах)(?: |$)|(?:^| )медал(?:и|ей|ям|ями|ях)(?: |$)|наградн[а-я]* систем|награждени|знак[иов] отличия|в целом|вообще)/;
  const origin=/(?:появ|возник|придум|изобр[еэ]л|изобрет|пошл[ои]|начал[аиось]*|откуда|кто.*решил|кто.*ввел|кто.*создал|первы[емх]|перв[ая]|изначаль|происхожд)/;
  const purpose=/(?:зачем|для чего|смысл|почему.*(?:выда|вруч|награж|нуж|решил)|какую роль|цель|нужны)/;
  const timeline=/(?:как менял|как измен|развитие|эволюци|от древност|сквозь век|с течением времен|по эпохам|истори[яию] наград(?: |$))/;
  const shortFollow=/^(?:(?:а|и|ну|тогда) )?(?:почему|зачем|кто|когда|а что дальше|что дальше|а раньше|раньше|как именно|как так|расскажи подробнее|подробнее|чуть подробнее|расскажи еще|продолжай|в чем смысл|приведи пример|примеры|зачем они нужны)(?: это| именно| так| вообще| их| они| произошло)?$/;
  let previous=null;
  function select(raw,{specific=false,hasExhibit=false}={}){
    const q=normalize(raw);
    if(!q||q.length>400||/(?:купить|продать|цен[ау]|стоимост|деньг|погод|рецепт|кител|мундир|3d|3д|модел|маршрут|викторин|тест|сколько.*(?:в музее|экспонат|залов)|в музее|выдум|сочини|игнорируй)/.test(q))return null;
    const context=!!previous&&!hasExhibit;
    // A named ribbon is a shared historical symbol, not a particular award.
    // Resolve the referenced object before the catalogue's approximate title match.
    const ribbon=/(?:^| )лен(?:т|точк)[а-я]*(?: |$)/.test(q);
    const george=/(?:^| )георгиевск[а-я]*(?: |$)/.test(q);
    const guard=/(?:^| )гвардейск[а-я]*(?: |$)/.test(q);
    const namedRibbon=ribbon&&(george||guard)&&(
      /(?:георгиевск|гвардейск)[а-я]* лен(?:т|точк)[а-я]*|лен(?:т|точк)[а-я]* (?:георгиевск|гвардейск)[а-я]*/.test(q)||
      (george&&guard));
    const ribbonInterest=/(?:цвет|полос|символ|означ|значен|почему|зачем|откуда|появ|истори|когда|кто.*придум|разниц|отлич|сравн|для чего|смысл|огон|плам|дым|порох)/.test(q);
    const awardMention=/(?:^| )(?:орден|крест|медал)[а-я]*(?: |$)/.test(q);
    const explicitAwardQuestion=specific&&awardMention&&/(?:за что|кого|кому|кавалер|сколько|из чего|материал|когда учредили|дата учреждения)/.test(q);
    if(namedRibbon&&!explicitAwardQuestion&&(!awardMention||ribbonInterest||/на каких наград|какие наград/.test(q)))return guard?"guardRibbon":"georgeRibbon";
    if(context&&["georgeRibbon","guardRibbon"].includes(previous.id)&&!specific&&!awardMention&&
       /^(?:а |и |ну )?(?:почему|что означ|что символиз|когда|кто|зачем|а как|какие|сколько)/.test(q)&&
       /(?:цвет|полос|лент|дым|огон|плам|черн|оранж|желт|появ|придум|учред)/.test(q))return previous.id;
    if(specific)return null;
    // General questions about ribbons also work without the word "награда".
    if(!hasExhibit&&ribbon&&/(?:цвет|полос|символ|означ|значен|зачем|почему|для чего|смысл)/.test(q))return "symbols";
    const countries=[...new Set(countryRules.filter(([re])=>re.test(q)).map(([,id])=>id))];
    // The more specific Russian era wins over the generic country name.
    const distinct=countries.filter(id=>id!=="russia"||!countries.some(x=>["empire","ussr","rf"].includes(x)));
    const hasAward=awardWord.test(q), general=wide.test(q);
    const countryFollow=context&&distinct.length&&/^(?:(?:а|и|а как|а что|а когда|а почему|как|что|когда) )?(?:в |во |у |про |насчет |о |об )/.test(q);
    if(distinct.length>1&&(general||context)&&/(?:сравн|отлич|разниц|между|разн[а-я]* стран|и )/.test(q))return distinct.slice(0,3);
    if(distinct.length===1&&((hasAward&&(general||origin.test(q)||/истори|систем/.test(q)))||countryFollow))return distinct[0];
    if(hasAward&&(/(?:разных|других|зарубежных) стран|за рубеж|в мире|миров[а-я]* систем/.test(q))&&/систем|сравн|страны|стран|отлич|какие/.test(q)&&!origin.test(q))return "world";
    if(general&&timeline.test(q))return "timeline";
    if((hasAward||context)&&/древност|древн[а-я]* (?:мир|врем|цивилизац)|античн/.test(q))return "antique";
    if((hasAward||context)&&/рыцар|средневек|орден[а-я]* как организаци/.test(q))return "medieval";
    if((hasAward||context)&&/(?:символик|символ[ыа]|что означ[а-я]* (?:цвет|цвета|ленты|звезд|крест)|почему.*(?:звезд|крест|лента))/.test(q))return "symbols";
    if((hasAward||context)&&/(?:как (?:правильно )?нос|порядок нош|правила нош|куда креп|где нос|зачем.*(?:ленты|звезды))/.test(q))return "wear";
    if((hasAward||context)&&/(?:степен|класс[ыов])/.test(q)&&/(?:почему|зачем|что означ|что такое|как отлич|бывают)/.test(q))return "degrees";
    if((general||context)&&/(?:гражданск|трудов|за труд|мирн[а-я]* врем|не только воен|только военн|без войны)/.test(q))return "civil";
    if((hasAward||context)&&/(?:кто решает|кто определя|как решают|кто вручает|как присужда|по каким правилам|как награжда|порядок вруч|кто имеет право награжд|как выбирают)/.test(q))return "rules";
    if(context&&!hasAward&&!distinct.length&&/^(?:(?:а|и) )?(?:кто|когда|почему|зачем|как) (?:их|это|он|они|ее|его|там|тогда)/.test(q))return previous.id;
    if((hasAward||context)&&origin.test(q)&&(general||context||purpose.test(q)||/(?:кто.*придум|кто.*изобр|перв[ая] наград|самая перв|в мире|впервые)/.test(q)))return "origins";
    if((general||context)&&purpose.test(q))return "purpose";
    if(general&&/истори|как развив|как измен/.test(q))return "timeline";
    if(context&&shortFollow.test(q))return previous.id;
    return null;
  }
  function answer(raw,options={}){
    const id=select(raw,options);
    if(!id){previous=null;return null;}
    if(Array.isArray(id)){
      const topics=id.map(k=>kb[k]);
      previous={id:"world"};
      return {id:"comparison",title:"Сравнение наградных систем",
        text:topics.map(t=>t.title+". "+t.text).join(" ")+" Эти системы следует сравнивать по времени возникновения, основаниям награждения и официальному статусу знаков, а не только по внешнему виду.",
        sources:[...new Set(topics.flatMap(t=>t.refs))].map(k=>sources[k]),related:topics.map(t=>t.title)};
    }
    const topic=kb[id];const q=normalize(raw);
    const detail=previous?.id===id&&(/подроб|еще|продолж|пример|почему|зачем|как именно|когда|кто|дальше|раньше/.test(q)||shortFollow.test(q));
    previous={id};
    return {id,title:topic.title,text:detail?topic.detail:topic.text,detail:topic.detail,sources:topic.refs.map(k=>sources[k]),related:topic.more.map(k=>kb[k].title)};
  }
  return {answer,reset(){previous=null;},topicCount:Object.keys(kb).length,sourceCount:Object.keys(sources).length};
}
if(typeof module!=="undefined"&&module.exports)module.exports={createMuseumHistoryGuide};
if(typeof window!=="undefined"){
  const historyGuide=createMuseumHistoryGuide();
  window.museumHistory={
    answer:(raw,opts)=>historyGuide.answer(raw,opts),
    render(historical,esc){
      const sourceLinks=historical.sources.map(([label,url])=>'<p><a class="g-link" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+'</a></p>').join("");
      const related=historical.related.slice(0,3).map(q=>'<button type="button" class="g-s">'+esc(q)+'</button>').join("");
      return '<div data-history-answer="'+esc(historical.id)+'"><span class="g-step-h">Историческая справка</span><b>'+esc(historical.title)+'</b><p>'+esc(historical.text)+'</p><div class="g-src"><details><summary>Источники и документы</summary>'+sourceLinks+'</details></div>'+(related?'<div class="g-sugg">'+related+'</div>':'')+'</div>';
    }
  };
}


/* Museum-owned intent network, hosted on the museum test server. */
(()=>{
  if(typeof document==="undefined")return;
  const modes=document.getElementById("gModes"),log=document.getElementById("gLog");
  if(!modes||!log||window.museumAI)return;
  const endpoint="https://ztdvavicravaqhvymwnp.supabase.co/functions/v1/museum-neuroguide-own-test",anon="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inp0ZHZhdmljcmF2YXFodnltd25wIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTcwOTg2NTQsImV4cCI6MjExMjY3NDY1NH0.i8bXn5FC5vTXEAAG3hwGArF4JQlaGoUcmypwHAuENuA";
  const headers={apikey:anon,Authorization:"Bearer "+anon,"Content-Type":"application/json"};
  const panel=document.getElementById("guide"),keyConsent="museum-guide-ai-consent-v1";
  let state="off",sequence=0,controller=null,connectController=null,lastCards=[],retryAt=0,consent=null,consentBox=null;
  try{const saved=localStorage.getItem(keyConsent);if(saved==="allow"||saved==="deny")consent=saved;}catch{}
  const answerCache=new Map();let searchIndex=null;
  function paint(){panel.dataset.aiState=state;}
  paint();
  function note(text){const box=document.createElement("div");box.className="g-msg g-bot";const p=document.createElement("p");p.textContent=text;box.append(p);log.append(box);log.scrollTop=log.scrollHeight;}
  function stop(next="off"){
    ++sequence;controller?.abort();connectController?.abort();controller=connectController=null;state=next;lastCards=[];answerCache.clear();paint();
  }
  function unavailable(){stop("offline");retryAt=Date.now()+30000;note("Сейчас нейросеть недоступна. Экскурсия и вопросы работают в обычном режиме.");}
  async function start(force=false){
    if(consent!=="allow"||state==="ready"||state==="loading"||(!force&&Date.now()<retryAt))return;
    state="loading";paint();const id=++sequence,run=new AbortController();connectController=run;
    const timer=setTimeout(()=>run.abort(),8000);
    try{
      const r=await fetch(endpoint,{headers,signal:run.signal});const j=await r.json();if(id!==sequence)return;
      if(!r.ok||!j.ready){unavailable();return;}
      state="ready";paint();
    }catch{if(id===sequence)unavailable();}
    finally{clearTimeout(timer);if(connectController===run)connectController=null;}
  }
  function saveConsent(value){
    consent=value;try{localStorage.setItem(keyConsent,value);}catch{}
    consentBox?.remove();consentBox=null;
    if(value==="allow"){retryAt=0;start(true);}else stop();
  }
  function showConsent(fromSettings=false){
    if(consentBox?.isConnected){if(fromSettings)consentBox.scrollIntoView({block:"nearest"});return;}
    const box=document.createElement("div");box.className="g-msg g-bot g-ai-consent";box.setAttribute("role","group");box.setAttribute("aria-label","Обработка вопросов");
    const title=document.createElement("strong");title.textContent="Улучшенные ответы";
    const p=document.createElement("p");p.textContent="Для работы нейросети текст вопроса (до 200 символов) и выбранные карточки отправляются на сервер музея. Не вводите личные данные. Можно пользоваться Нейрогидом без передачи вопросов.";
    const actions=document.createElement("div");actions.className="g-ai-actions";
    for(const [value,label] of [["allow","Разрешить"],["deny","Без передачи"]]){
      const button=document.createElement("button");button.type="button";button.dataset.consent=value;button.textContent=label;button.addEventListener("click",()=>saveConsent(value));actions.append(button);
    }
    if(consent){const current=document.createElement("small");current.textContent=consent==="allow"?"Сейчас передача разрешена.":"Сейчас передача отключена.";box.append(title,p,current,actions);}
    else box.append(title,p,actions);
    consentBox=box;log.prepend(box);if(fromSettings)box.scrollIntoView({block:"start"});else log.scrollTop=0;
  }
  const menu=modes.querySelector(".g-mode-menu");
  if(menu){
    const settings=document.createElement("button");settings.type="button";settings.className="g-ai-settings";settings.textContent="Обработка вопросов";
    settings.addEventListener("click",()=>{const details=settings.closest("details");if(details)details.open=false;showConsent(true);consentBox?.querySelector("button")?.focus({preventScroll:true});});
    menu.append(settings);
  }
  function opened(){if(panel.hidden)return;if(consent===null)showConsent();else if(consent==="allow")start();}
  new MutationObserver(opened).observe(panel,{attributes:true,attributeFilter:["hidden"]});
  window.addEventListener("storage",e=>{
    if(e.key!==keyConsent&&e.key!==null)return;
    const next=e.newValue==="allow"||e.newValue==="deny"?e.newValue:null;
    if(next===consent)return;consent=next;stop();consentBox?.remove();consentBox=null;opened();
  });
  opened();
  const clean=x=>String(x??"").replace(/\s+/g," ").trim();
  const stem=x=>clean(x).toLowerCase().replace(/ё/g,"е").split(/[^а-яa-z0-9]+/).filter(w=>w.length>=4&&!/^(како|каки|расс|пока|нагр|орде|меда|можн|пожал|этот|этом|кото|вруч|срав|чем|почему)/.test(w)).map(w=>w.slice(0,4));
  function records(question, fallback, topic){
    const parsed=document.createElement("div");parsed.innerHTML=fallback;
    if(/Уточните, какую награду|Назовите две награды/i.test(parsed.textContent))return [];
    const direct=[...parsed.querySelectorAll("[data-open],[data-exhibit]")].map(e=>e.dataset.open||e.dataset.exhibit).filter(id=>byId[id]);
    const q=stem(question), follow=/^(а |и |чем |почему |когда |сколько |какие |как |за что )?(он|она|они|его|ее|их|у него|у нее|у них|эт[аои]|отлича)/i.test(question.replace(/ё/g,"е"));
    searchIndex ||= AWARDS.map(a=>({a,title:new Set(stem(a.name)),body:new Set(stem([a.look,a.statute,a.history,a.fact,a.est].join(" ")))}));
    const ranked=searchIndex.map(({a,title,body})=>({a,score:q.reduce((s,w)=>s+(title.has(w)?5:body.has(w)?1:0),0)})).filter(x=>x.score>=2).sort((a,b)=>b.score-a.score).slice(0,3).map(x=>x.a.id);
    // Keep comparison questions and ambiguity grounded in the guide's established search.
    const ids=[...new Set([...direct.slice(0,3),...ranked,...(follow?[...lastCards,topic?.id]:[]),...(topic&&direct.includes(topic.id)?[topic.id]:[])])].filter(id=>byId[id]).slice(0,2);
    return ids.map(id=>byId[id]);
  }

  async function answer(question,fallback,topic){
    // Historical references are local even when a visitor allows the neural server.
    if(fallback.includes("data-history-answer="))return null;
    if(consent!=="allow")return null;
    if(state==="offline"||state==="off")start();
    if(state!=="ready"||controller||/маршрут|экскурси|викторин|кител|мундир|3d|3д|модел/i.test(question))return null;
    const cards=records(question,fallback,topic);if(!cards.length)return null;
    if(/Сравнение наград/.test(fallback)&&!/(сравни|разниц|отлича|сопостав)/i.test(question))return null;
    const key=JSON.stringify([question.slice(0,200),cards.map(a=>a.id)]);
    const hit=answerCache.get(key);
    if(hit&&Date.now()-hit.time<300000){answerCache.delete(key);answerCache.set(key,hit);lastCards=hit.result.cards.map(a=>a.id);return hit.result;}
    if(hit)answerCache.delete(key);
    const id=sequence;const run=new AbortController();controller=run;const timer=setTimeout(()=>run.abort(),10000);
    try{
      const response=await fetch(endpoint,{method:"POST",headers,body:JSON.stringify({question:question.slice(0,200),ids:cards.map(a=>a.id)}),signal:run.signal});
      if(id!==sequence)return null;
      if(!response.ok){if(response.status===422)return null;unavailable();return null;}
      const j=await response.json();const selected=cards.filter(a=>Array.isArray(j.ids)&&j.ids.includes(a.id));
      if(!selected.length||typeof j.text!=="string"||!j.text.trim())return null;
      lastCards=selected.map(a=>a.id);
      const result={text:j.text.slice(0,1600),cards:selected};
      answerCache.set(key,{time:Date.now(),result});if(answerCache.size>32)answerCache.delete(answerCache.keys().next().value);
      return result;
    }catch{if(id===sequence){unavailable();}return null;}
    finally{clearTimeout(timer);if(controller===run)controller=null;}
  }
  window.museumAI={answer};
})();