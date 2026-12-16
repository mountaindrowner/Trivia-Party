/* Jingle Mingle: everything the Christmas mixer is made of.

   QUESTIONS: the quick "about me" questions people answer on their phones when they drop in. Light, warm and easy
   for every age (kids, grandparents, first-time visitors): Christmas traditions, treats, movies and music, gifts,
   winter, the Christmas story, and a little silliness. Nothing personal: no family situations, money or looks.
     pair  this or that: a = [2 options]
     pick  pick one: a = [3 or 4 options]
     yes   yes or no: find = how a "yes" reads in Mingle Bingo ("has a real tree")
     text  a short typed answer (checked by the server's word filter): hint = the placeholder
   finds (pair and pick): how each option reads in Mingle Bingo, or null when it doesn't make a good square.
   core: true marks broad questions everyone gets first, so the room can be compared and matched.

   TAGS: Gift Tags halves (each word appears once in the whole list, so "Jingle" can only belong with "Bells").
   TRIO: the three-way tag for an odd one out. CAROLS: Carol Crews' lines, one word per crew member.
   CREWS: the crews' ornaments. TALK: something to ask each other once you've found your people. */
window.JM_DATA = {
  CATS: {
    trad: "🎄 Traditions", treats: "🍪 Treats", screen: "🎬 Movies & music", gifts: "🎁 Gifts", story: "⭐ The Christmas story",
    winter: "❄️ Winter", silly: "🦌 Just for fun", memories: "🧸 Christmas memories",
  },
  QUESTIONS: [
    /* ---------- 🎄 Traditions ---------- */
    { c: "trad", t: "pair", q: "Real tree or fake tree?", a: ["Real tree", "Fake tree"], finds: ["has a real tree", "has a fake tree"], core: true },
    { c: "trad", t: "pair", q: "Presents on Christmas Eve or Christmas morning?", a: ["Christmas Eve", "Christmas morning"], finds: ["opens presents on Christmas Eve", "opens presents on Christmas morning"], core: true },
    { c: "trad", t: "pair", q: "White lights or colored lights?", a: ["White", "Colored"], finds: ["likes white lights best", "likes colored lights best"], core: true },
    { c: "trad", t: "pair", q: "Decorate before Thanksgiving or after?", a: ["Before", "After"], finds: ["decorates before Thanksgiving", "waits until after Thanksgiving"] },
    { c: "trad", t: "pair", q: "Tinsel on the tree?", a: ["Yes, tinsel!", "No tinsel"], finds: ["loves tinsel", null] },
    { c: "trad", t: "pair", q: "Stockings: first thing or last thing?", a: ["First", "Last"], finds: ["opens stockings first", "saves stockings for last"] },
    { c: "trad", t: "pick", q: "What goes on top of the tree?", a: ["A star", "An angel", "A bow", "Something silly"], finds: ["has a star on top of their tree", "has an angel on top of their tree", "has a bow on top of their tree", "has something silly on top of their tree"] },
    { c: "trad", t: "yes", q: "Do you have matching Christmas pajamas?", find: "has matching Christmas pajamas" },
    { c: "trad", t: "yes", q: "Have you ever been caroling door to door?", find: "has been caroling door to door", core: true },
    { c: "trad", t: "yes", q: "Do you have an Elf on the Shelf?", find: "has an Elf on the Shelf" },
    { c: "trad", t: "yes", q: "Do you put lights on the outside of your house?", find: "puts up outside lights" },
    { c: "trad", t: "yes", q: "Do you still have an ornament you made as a kid?", find: "still has an ornament they made as a kid" },
    { c: "trad", t: "yes", q: "Do you drive around to look at Christmas lights?", find: "drives around to see the lights" },
    { c: "trad", t: "text", q: "Your favorite Christmas tradition, in a few words?", hint: "Cinnamon rolls on Christmas morning" },

    /* ---------- 🍪 Treats ---------- */
    { c: "treats", t: "pair", q: "Hot cocoa or apple cider?", a: ["Hot cocoa", "Apple cider"], finds: ["picks hot cocoa", "picks apple cider"], core: true },
    { c: "treats", t: "pair", q: "Candy canes: yum or yuck?", a: ["Yum", "Yuck"], finds: ["loves candy canes", "can't stand candy canes"] },
    { c: "treats", t: "pair", q: "Fruitcake: love it or leave it?", a: ["Love it", "Leave it"], finds: ["actually likes fruitcake", null] },
    { c: "treats", t: "pair", q: "Eggnog: yes please or no thanks?", a: ["Yes please", "No thanks"], finds: ["likes eggnog", null] },
    { c: "treats", t: "pick", q: "Best Christmas cookie?", a: ["Sugar cookies", "Gingerbread", "Chocolate chip", "Snickerdoodles"], finds: ["picks sugar cookies", "picks gingerbread", "picks chocolate chip", "picks snickerdoodles"], core: true },
    { c: "treats", t: "pick", q: "The main dish at Christmas dinner?", a: ["Ham", "Turkey", "Tamales", "Anything with gravy"], finds: ["has ham at Christmas", "has turkey at Christmas", "has tamales at Christmas", null] },
    { c: "treats", t: "pick", q: "Marshmallows in your cocoa?", a: ["Lots", "A few", "None", "Whipped cream instead"], finds: ["wants lots of marshmallows", null, null, "wants whipped cream on cocoa"] },
    { c: "treats", t: "yes", q: "Have you ever made a gingerbread house?", find: "has made a gingerbread house", core: true },
    { c: "treats", t: "yes", q: "Have you ever left cookies out for Santa?", find: "has left cookies out for Santa" },
    { c: "treats", t: "yes", q: "Do you bake Christmas cookies every year?", find: "bakes Christmas cookies every year" },
    { c: "treats", t: "text", q: "The best Christmas treat someone makes for you?", hint: "Grandma's fudge" },

    /* ---------- 🎬 Movies & music ---------- */
    { c: "screen", t: "pick", q: "Best Christmas movie?", a: ["Elf", "Home Alone", "The Grinch", "It's a Wonderful Life"], finds: ["picks Elf", "picks Home Alone", "picks The Grinch", "picks It's a Wonderful Life"], core: true },
    { c: "screen", t: "pick", q: "Best Christmas song?", a: ["Silent Night", "Jingle Bells", "All I Want for Christmas Is You", "O Holy Night"], finds: ["picks Silent Night", "picks Jingle Bells", "picks All I Want for Christmas", "picks O Holy Night"] },
    { c: "screen", t: "pick", q: "When should Christmas music start?", a: ["November 1st", "After Thanksgiving", "December only", "Christmas Eve"], finds: ["starts Christmas music in November", "waits until after Thanksgiving", "plays it in December only", null] },
    { c: "screen", t: "pair", q: "Charlie Brown or the Grinch?", a: ["Charlie Brown", "The Grinch"], finds: ["picks Charlie Brown", "picks the Grinch"] },
    { c: "screen", t: "pair", q: "Christmas movie: funny or cozy?", a: ["Funny", "Cozy"], finds: ["likes a funny Christmas movie", "likes a cozy Christmas movie"] },
    { c: "screen", t: "yes", q: "Can you quote a whole scene from a Christmas movie?", find: "can quote a Christmas movie" },
    { c: "screen", t: "yes", q: "Have you ever sung in a Christmas choir or program?", find: "has sung in a Christmas program", core: true },
    { c: "screen", t: "yes", q: "Have you seen The Nutcracker live?", find: "has seen The Nutcracker live" },
    { c: "screen", t: "text", q: "A Christmas movie line you can quote?", hint: "Son of a nutcracker!" },

    /* ---------- 🎁 Gifts ---------- */
    { c: "gifts", t: "pair", q: "Giving gifts or getting gifts?", a: ["Giving", "Getting"], finds: ["loves giving gifts", "loves getting gifts"], core: true },
    { c: "gifts", t: "pair", q: "Wrap it neatly or gift bags all the way?", a: ["Wrap it neatly", "Gift bags"], finds: ["wraps presents neatly", "uses gift bags"], core: true },
    { c: "gifts", t: "pair", q: "Shop early or last minute?", a: ["Early", "Last minute"], finds: ["shops early", "shops at the last minute"], core: true },
    { c: "gifts", t: "pick", q: "Best stocking stuffer?", a: ["Candy", "Socks", "A gift card", "A tiny toy"], finds: ["wants candy in their stocking", "wants socks in their stocking", "wants a gift card", "wants a tiny toy"] },
    { c: "gifts", t: "yes", q: "Have you ever peeked at a present early?", find: "has peeked at a present early", core: true },
    { c: "gifts", t: "yes", q: "Have you ever re-gifted something?", find: "has re-gifted something" },
    { c: "gifts", t: "yes", q: "Have you done a white elephant gift swap?", find: "has done a white elephant swap" },
    { c: "gifts", t: "yes", q: "Have you ever made someone a homemade gift?", find: "has made a homemade gift" },
    { c: "gifts", t: "text", q: "The best gift you ever got?", hint: "A red bike" },

    /* ---------- ⭐ The Christmas story ---------- */
    { c: "story", t: "pick", q: "Your favorite part of the Christmas story?", a: ["The angels", "The shepherds", "The wise men", "Baby Jesus in the manger"], finds: ["loves the angels in the story", "loves the shepherds in the story", "loves the wise men in the story", "loves the manger scene"], core: true },
    { c: "story", t: "pair", q: "In the Christmas pageant: angel or shepherd?", a: ["Angel", "Shepherd"], finds: ["would be an angel", "would be a shepherd"] },
    { c: "story", t: "pick", q: "Which gift would you have brought to Jesus?", a: ["Gold", "Frankincense", "Myrrh", "A casserole"], finds: ["would bring gold", "would bring frankincense", "would bring myrrh", "would bring a casserole"] },
    { c: "story", t: "yes", q: "Do you have a nativity set at home?", find: "has a nativity set", core: true },
    { c: "story", t: "yes", q: "Have you ever been in a Christmas pageant?", find: "has been in a Christmas pageant" },
    { c: "story", t: "yes", q: "Do you read the Christmas story (Luke 2) on Christmas?", find: "reads Luke 2 on Christmas" },
    { c: "story", t: "yes", q: "Do you know all the words to Silent Night?", find: "knows all the words to Silent Night" },
    { c: "story", t: "text", q: "Your favorite Christmas carol or hymn?", hint: "O Come All Ye Faithful" },

    /* ---------- ❄️ Winter ---------- */
    { c: "winter", t: "pair", q: "Snow day: go sledding or stay in?", a: ["Sledding", "Stay in"], finds: ["goes sledding on snow days", "stays in on snow days"], core: true },
    { c: "winter", t: "pair", q: "Snowman or snow angel?", a: ["Snowman", "Snow angel"], finds: ["builds snowmen", "makes snow angels"] },
    { c: "winter", t: "pick", q: "Perfect Christmas weather?", a: ["Lots of snow", "Crisp and cold", "Warm and sunny", "I'm inside anyway"], finds: ["wants lots of snow", "wants it crisp and cold", "wants a warm Christmas", null] },
    { c: "winter", t: "yes", q: "Have you ever had a white Christmas?", find: "has had a white Christmas" },
    { c: "winter", t: "yes", q: "Have you ever ice skated outside?", find: "has ice skated outside" },
    { c: "winter", t: "yes", q: "Have you spent Christmas somewhere warm?", find: "has had Christmas somewhere warm" },
    { c: "winter", t: "yes", q: "Have you ever built a snowman taller than you?", find: "has built a snowman taller than them" },

    /* ---------- 🦌 Just for fun ---------- */
    { c: "silly", t: "pair", q: "Would you rather be one of Santa's elves or one of his reindeer?", a: ["Elf", "Reindeer"], finds: ["would be an elf", "would be a reindeer"], core: true },
    { c: "silly", t: "pair", q: "Ugly Christmas sweater: proudly or no thanks?", a: ["Proudly", "No thanks"], finds: ["wears an ugly sweater proudly", null] },
    { c: "silly", t: "pair", q: "Would you rather drive the sleigh or deliver the presents?", a: ["Drive the sleigh", "Deliver the presents"], finds: ["would drive the sleigh", "would deliver the presents"] },
    { c: "silly", t: "pick", q: "Which reindeer are you?", a: ["Rudolph", "Dasher", "Blitzen", "Comet"], finds: ["is a Rudolph", "is a Dasher", "is a Blitzen", "is a Comet"] },
    { c: "silly", t: "pick", q: "When are you up on Christmas morning?", a: ["Before sunrise", "Around 7", "Whenever", "Someone drags me up"], finds: ["is up before sunrise on Christmas", null, "sleeps in on Christmas", "has to be dragged out of bed"] },
    { c: "silly", t: "yes", q: "Did you ever stay up trying to catch Santa?", find: "stayed up trying to catch Santa" },
    { c: "silly", t: "yes", q: "Can you name all of Santa's reindeer?", find: "can name all of Santa's reindeer" },
    { c: "silly", t: "yes", q: "Do you have a Christmas sweater on right now?", find: "is wearing something Christmassy right now" },

    /* ---------- 🧸 Christmas memories ---------- */
    { c: "memories", t: "pick", q: "As a kid, the best part of Christmas was...", a: ["The presents", "Family", "The food", "No school"], finds: ["loved the presents as a kid", "loved the family time as a kid", "loved the food as a kid", "loved having no school"] },
    { c: "memories", t: "yes", q: "Have you ever spent Christmas in another country?", find: "has spent Christmas in another country" },
    { c: "memories", t: "yes", q: "Have you ever gotten a pet for Christmas?", find: "has gotten a pet for Christmas" },
    { c: "memories", t: "text", q: "A Christmas memory that makes you smile?", hint: "Sledding with my cousins" },
  ],

  /* Gift Tags: two halves to find each other. Every word is used once, so a half has exactly one match. */
  TAGS: [
    ["Silent", "Night"], ["Jingle", "Bells"], ["Candy", "Cane"], ["Hot", "Cocoa"], ["Gingerbread", "House"], ["Christmas", "Eve"],
    ["Snow", "Flake"], ["Mistle", "Toe"], ["Stocking", "Stuffer"], ["Ugly", "Sweater"], ["Milk", "Cookies"], ["Frosty", "Snowman"],
    ["Mary", "Joseph"], ["Wise", "Men"], ["Deck", "the Halls"], ["Joy", "to the World"], ["Feliz", "Navidad"], ["Egg", "Nog"],
    ["North", "Pole"], ["Santa", "Claus"], ["Wrapping", "Paper"], ["Fruit", "Cake"], ["Polar", "Express"], ["Peppermint", "Bark"],
    ["Away in a", "Manger"], ["Little", "Drummer Boy"], ["Winter", "Wonderland"], ["Yule", "Log"], ["Tree", "Topper"],
    ["Angel", "Gabriel"], ["Star of", "Bethlehem"], ["Nutcracker", "Ballet"], ["Advent", "Calendar"], ["Rudolph", "Reindeer"],
    ["Sugar", "Plum"], ["Bah", "Humbug"], ["Merry", "and Bright"], ["Elf", "on the Shelf"], ["Sleigh", "Ride"], ["Holly", "Jolly"],
    ["Glad", "Tidings"], ["Peace", "on Earth"], ["Shepherds", "Flock"], ["Twelve Days", "of Christmas"], ["Ice", "Skates"],
  ],
  TRIO: ["Gold", "Frankincense", "Myrrh"],

  /* Carol Crews: each member of a crew gets one word of a carol; together they work out which carol it is. */
  CAROLS: [
    ["We", "Three", "Kings"], ["O", "Holy", "Night"], ["Let", "It", "Snow"], ["Deck", "the", "Halls"], ["Jingle", "Bell", "Rock"],
    ["The", "First", "Noel"], ["Silver", "and", "Gold"],
    ["Joy", "to", "the", "World"], ["Away", "in", "a", "Manger"], ["Here", "Comes", "Santa", "Claus"], ["Angels", "We", "Have", "Heard"],
    ["Frosty", "the", "Snow", "Man"], ["God", "Rest", "Ye", "Merry"],
    ["Hark", "the", "Herald", "Angels", "Sing"], ["O", "Come", "All", "Ye", "Faithful"], ["O", "Little", "Town", "of", "Bethlehem"],
    ["I'll", "Be", "Home", "for", "Christmas"], ["Have", "a", "Holly", "Jolly", "Christmas"],
    ["We", "Wish", "You", "a", "Merry", "Christmas"], ["Go", "Tell", "It", "on", "the", "Mountain"], ["It", "Came", "Upon", "the", "Midnight", "Clear"],
  ],
  CREWS: [
    ["🔴", "Red Baubles", "#e0303c"], ["⭐", "Gold Stars", "#f2b632"], ["🔔", "Silver Bells", "#b8c4d6"], ["❄️", "Snowflakes", "#7fd1ff"],
    ["🎀", "Green Bows", "#2fae5a"], ["🕯️", "Candles", "#ffd27a"], ["🍬", "Candy Canes", "#ff5a7a"], ["🧦", "Stockings", "#c0392b"],
    ["🦌", "Reindeer", "#a0673a"], ["⛄", "Snowmen", "#e8f4ff"], ["🎁", "Presents", "#9b59d0"], ["🍪", "Cookies", "#d89b5a"],
    ["🎄", "Trees", "#1f8f4a"], ["👼", "Angels", "#fff2b3"], ["🛷", "Sleighs", "#c86b3c"], ["🧤", "Mittens", "#4a7bd0"],
    ["☕", "Cocoas", "#8b5a3c"], ["🐑", "Sheep", "#f4efe6"], ["🐫", "Camels", "#d2a464"], ["🌟", "Bright Stars", "#ffe066"],
  ],

  /* Once you've found your people: something to ask each other. */
  TALK: [
    "What's a Christmas tradition you'd never skip?", "What's the best Christmas you can remember?", "What's one thing on your Christmas list this year?",
    "Who's the best gift-giver you know, and why?", "What's your favorite Christmas smell?", "What's a Christmas song you can't stand?",
    "What did Christmas look like when you were a kid?", "What are you most looking forward to this Christmas?", "What's the funniest gift you've ever gotten?",
    "Where will you be on Christmas morning?", "What's your favorite thing about this time of year?", "Sweet or savory Christmas breakfast?",
    "What's a Christmas movie you watch every single year?", "What's one way you'd like to bless someone this Christmas?",
    "What's your favorite part of the Christmas story, and why?", "If you could spend Christmas anywhere, where would it be?",
  ],
};
