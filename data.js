// HuntingCoach content. Regulations are for Arizona 2026-27; always verify in the current AZGFD booklet.
const REGS_CHECKED = '2026-12-17 against the 2026-27 AZGFD booklet';

const SEASONS = [
  { id: 'cottontail', name: 'Cottontail rabbit', state: 'AZ', open: '2026-07-01', close: '2027-06-30', bag: 5, poss: 15,
    methods: 'Any lawful method statewide. In metro units 11M, 25M, 26M and 38M: shotgun shooting shot, bow, crossbow, air gun or slingshot only.', src: 'https://www.azgfd.com/?p=5358' },
  { id: 'quail', name: "Gambel's and scaled quail", state: 'AZ', open: '2026-10-16', close: '2027-02-07', bag: 15, poss: 45,
    methods: 'Shotgun or handgun shooting shot only, bow, crossbow, air guns, falconry, dogs', src: 'https://www.azgfd.com/?p=5358' },
  { id: 'mearns', name: "Mearns' (Montezuma) quail", state: 'AZ', open: '2026-12-04', close: '2027-02-07', bag: 8, poss: 24,
    methods: 'Same as quail. Counts inside the 15 quail daily bag. AZGFD asks hunters to take fewer this year.', src: 'https://www.azgfd.com/?p=5358' }
];

const BAG = { cottontail: 5, quail: 15 };

const LESSONS = [
  {
    id: 'l1', n: 1, title: 'The four rules of firearm safety', level: 0, mins: 4,
    body: [
      ['p', 'Learn these until you say them in your sleep. Every hunting accident breaks at least one.'],
      ['ol', [
        'Treat every firearm as if it is loaded.',
        'Always point the muzzle in a safe direction.',
        'Be sure of your target and what is in front of it and beyond it.',
        'Keep your finger outside the trigger guard until you are ready to shoot.'
      ]],
      ['h', 'In the field, add these'],
      ['ul', [
        'Unload before you cross a fence or wash bank, or climb anything.',
        'Never use a scope to identify people.',
        'Agree on safe zones of fire with every partner before you walk. In a line, nobody shoots across the line.',
        'In the desert, a .22 bullet skips off rock and can travel over a mile. Only shoot into dirt.',
        'Wear blaze orange when big game seasons overlap your hunt, even where it is not required.'
      ]]
    ],
    quiz: [
      { q: 'A partner hands you a shotgun and says it is unloaded. What do you do?', a: ['Trust them and carry it', 'Treat it as loaded and check it yourself', 'Dry fire it to be sure'], c: 1 },
      { q: 'A cottontail sits on a ridge with sky behind it. Do you shoot your .22?', a: ['Yes, it is a clear shot', 'No, there is no backstop', 'Only if it is close'], c: 1 },
      { q: 'You reach a barbed wire fence. What comes first?', a: ['Unload, then cross', 'Climb carefully with the safety on', 'Hand the loaded gun over the fence'], c: 0 }
    ]
  },
  {
    id: 'l2', n: 2, title: 'Reading your regulations', level: 0, mins: 5,
    body: [
      ['p', 'The current AZGFD regulations booklet is the final word, not your mentor and not this app. Before every new hunt, find these for your target species:'],
      ['ul', [
        'Season dates and any closed areas',
        'Legal shooting hours',
        'Daily bag and possession limits',
        'Legal methods and weapons',
        'Blaze orange rules',
        'Tagging and check-in (none for cottontail or quail)',
        'Carcass and transport rules, such as keeping a wing or foot on quail'
      ]],
      ['h', 'Arizona small game right now'],
      ['ul', [
        'Cottontail: open all year (July 1, 2026 to June 30, 2027). 5 a day, 15 in possession.',
        "Gambel's and scaled quail: Oct. 16, 2026 to Feb. 7, 2027. 15 a day, 45 in possession.",
        'Quail: shotgun or handgun shooting shot only. Cottontail: any lawful method, except in the metro units around Phoenix and Tucson (11M, 25M, 26M, 38M), where firearms are limited to a shotgun shooting shot.',
        'Shooting hours: daylight. The booklet has a sunrise and sunset chart for Phoenix. In general, if you can see well enough to shoot safely, you are legal.',
        'Municipal and county parks and preserves, golf courses and airports are not open, even inside an open unit.',
        'Game you carry must be identifiable as to species. Each quail needs a fully feathered head, a fully feathered wing, or a leg with the foot attached until you get home.',
        'No shooting within a quarter mile of an occupied home, cabin or camp without the owner\u2019s permission.'
      ]],
      ['h', 'Whose land are you on?'],
      ['p', 'BLM and national forest land are open to hunting unless posted. State trust land needs a recreation permit, or your hunting license while you are actually hunting. Check the current rule. Tribal land needs a tribal permit. On private land, get permission in writing. In Texas, almost everything is private.'],
      ['link', 'AZGFD hunting regulations', 'https://www.azgfd.com/hunting/regulations/']
    ],
    quiz: [
      { q: 'Where does the final word on a bag limit come from?', a: ['This app', 'The current AZGFD booklet', 'A hunting forum'], c: 1 },
      { q: 'Can you hunt quail with your .22 rifle in Arizona?', a: ['Yes', 'No, shot only for upland birds', 'Only on the ground'], c: 1 }
    ]
  },
  {
    id: 'l3', n: 3, title: 'Fair chase and ethics', level: 0, mins: 4,
    body: [
      ['p', 'The law is the minimum. Ethics is what you do when nobody is watching.'],
      ['p', 'Your core rule: you hunt only what you will eat, and you eat what you take. No trophy-only kills, no shooting for fun, and no wasted animals.'],
      ['h', 'Before every hunt, ask yourself'],
      ['ul', [
        'Do I have a plan to cool the meat? Is there a cooler with ice in the truck?',
        'Do I have the freezer space?',
        'Do I know how to clean this animal and turn it into meals?'
      ]],
      ['h', 'In the field'],
      ['ul', [
        'Pass on any shot you are not sure of.',
        'Follow up every animal you hit until you find it or run out of sign.',
        'Keep every bit of usable meat.',
        'Leave gates as you found them, and leave the land cleaner than you found it.'
      ]]
    ],
    quiz: [
      { q: 'A rabbit is 60 yards out in brush and you are not sure of the shot. You:', a: ['Take it, the .22 reaches', 'Pass and try to close the distance', 'Shoot near it to make it run'], c: 1 }
    ]
  },
  {
    id: 'l4', n: 4, title: 'Your guns and their jobs', level: 1, mins: 5,
    body: [
      ['p', 'You already own a complete starter set. Here is each gun\u2019s job.'],
      ['h', 'Ruger .22 takedown: sitting rabbits'],
      ['p', 'Quiet, light and cheap to shoot, and it fits in a backpack. Aim for the head on a sitting cottontail, which saves the meat, from inside about 40 yards. A .22 rimfire is never a big game gun.'],
      ['h', '12 gauge: quail and running rabbits'],
      ['p', 'Use an improved cylinder or modified choke. Use #7.5 or #8 shot for quail and #6 or #7.5 for rabbits, and keep shots inside about 30 yards. Pattern it on paper at 25 yards so you know where it hits. Later on, it is also your turkey gun.'],
      ['h', 'Ruger American .308: deer, javelina, elk'],
      ['p', 'A proven cartridge for all three, with a quality bonded or monolithic bullet. Not a small game gun.'],
      ['h', 'Beginner bow: practice now, hunt later'],
      ['p', 'Shoot it a few times a week at 10 to 20 yards. Before you hunt with it, have a pro shop confirm the draw weight.']
    ],
    quiz: [
      { q: 'Best gun for a covey rise of Gambel\u2019s quail?', a: ['.22', '12 gauge with #7.5 shot', '.308'], c: 1 }
    ]
  },
  {
    id: 'l5', n: 5, title: 'Marksmanship good enough to hunt', level: 1, mins: 4,
    body: [
      ['p', 'Your rifle standard: a first-shot hit on a cold barrel, from a field position, at your hunting distance. For rabbits with the .22, that means a 2-inch circle at 25 yards. That is about the size of a cottontail\u2019s head.'],
      ['h', 'Drills'],
      ['ul', [
        '.22: 5 shots from sitting, 5 kneeling and 5 off shooting sticks at 25 yards. Log your hits.',
        'Shotgun: break 25 clays at a public range. Flying quail are fast and low, so practice crossing and going-away targets.',
        'Shotgun mount: 20 slow mounts at home, empty and checked, with eyes on a spot on the wall. The gun comes to your face; your face does not go down to the gun.'
      ]],
      ['p', 'Know your maximum range and never stretch it.']
    ]
  },
  {
    id: 'l6', n: 6, title: 'Core gear for a desert day hunt', level: 1, mins: 3,
    body: [
      ['ul', [
        'Blaze orange hat; layers (it is freezing at dawn and 70\u00b0F by noon in winter); broken-in boots; snake gaiters in warm months.',
        'Knife and sharpener, nitrile gloves, zip bags or game bags, and a trash bag for rabbit remains.',
        'At least 3 liters of water, plus more in the truck. A cooler with ice in the truck.',
        'Headlamp, phone with this app, power bank, map and compass.',
        'Whistle, first aid kit with a tourniquet, tweezers and a comb for cholla.',
        'License on you.'
      ]],
      ['p', 'The Kit tab has the full checklists you can tick off.']
    ]
  },
  {
    id: 'sp-cottontail', n: 'S1', title: 'Cottontails in Arizona', level: 2, mins: 6, species: true,
    body: [
      ['h', 'Know your rabbit'],
      ['p', 'The desert cottontail lives across most of Arizona\u2019s low country. Look for the white cotton tail, short ears and a football-sized body. Jackrabbits are bigger, with very long black-tipped ears, and live in open flats.'],
      ['h', 'When and where'],
      ['ul', [
        'First light and the last hour before sunset. October through March is best.',
        'Brushy washes, mesquite and hackberry thickets, packrat nests in cholla, and edges where brush meets open ground.',
        'On cold mornings, check sunny edges where they warm up.',
        'Sign: pea-sized round droppings, and stems nipped off at a clean 45\u00b0 angle.'
      ]],
      ['h', 'How to hunt them'],
      ['ol', [
        'Walk slowly. Take 15 to 20 steps, then stand still for 30 seconds. Stopping is what breaks a rabbit\u2019s nerve.',
        'Look for pieces of a rabbit: an eye, an ear, a round grey shape.',
        'A jumped rabbit often stops at 20 to 30 yards to look back. Be ready.',
        'Sitting rabbit: .22 to the head. Running rabbit: 12 gauge, swing through it. In the metro units around Phoenix and Tucson (11M, 25M, 26M, 38M), use the shotgun only.'
      ]],
      ['h', 'Field care'],
      ['ul', [
        'Gloves on. Check the liver: dark red is good. White or yellow spots can mean tularemia. Do not eat it; bag the whole rabbit and pack it out.',
        'Warbles (botfly larvae) in warm months are harmless. Cut them away.',
        'Skin and gut soon after the shot, then get it on ice.',
        'Pack out the guts and hide in a bag (RHDV2). Report any dead rabbits you find to AZGFD: 623-236-7201.',
        'Cook to 160\u00b0F. Fry young rabbits, and braise older ones.'
      ]]
    ],
    quiz: [
      { q: 'Best time to walk washes for cottontails?', a: ['Noon', 'First light', 'Midnight'], c: 1 },
      { q: 'The liver has white spots. You:', a: ['Cook it well and eat it', 'Discard the whole rabbit in a bag', 'Feed it to the dog'], c: 1 },
      { q: 'Daily bag for cottontail in Arizona (2026-27)?', a: ['3', '5', '15'], c: 1 }
    ]
  },
  {
    id: 'sp-quail', n: 'S2', title: "Gambel's quail in Arizona", level: 2, mins: 6, species: true,
    body: [
      ['h', 'Know your bird'],
      ['p', "Gambel's quail live in desert scrub below about 5,500 feet. Both cocks and hens are legal. They live in coveys, they run before they fly, and they call a lot, especially at first light."],
      ['h', 'How to hunt them'],
      ['ol', [
        'Start where washes with brush are near water. Listen at dawn for the covey call.',
        'When a covey runs, move fast to push them into the air. When they flush, pick one bird. Shooting at the whole covey hits nothing.',
        'After the covey breaks up, the single birds hold tight. Work the area slowly. Singles give the best shots.',
        'Never shoot at a low bird when anyone is out in front. Know where your partner is every second.'
      ]],
      ['h', 'Gun and load'],
      ['p', '12 gauge with improved cylinder or modified choke, #7.5 or #8 shot. Shots are mostly 15 to 30 yards. Shot only: no rifles for quail.'],
      ['h', 'Field care'],
      ['ul', [
        'Mark where each bird falls by a bush or rock, and walk straight to it. Downed quail run and hide.',
        'Keep birds cool and out of the sun. Clean them the same day.',
        'Leave a fully feathered wing, the head, or a leg with the foot on each bird until you get home. The law requires it, so do not breast them clean in the field.',
        'Bag: 15 a day, 45 in possession, through Feb. 7, 2027.',
        'In units 36A, 36B and 36C, endangered masked bobwhites may be present. Know your target.'
      ]]
    ],
    quiz: [
      { q: 'A covey of 20 flushes. You:', a: ['Shoot into the middle', 'Pick one bird and swing on it', 'Wait for them to land'], c: 1 }
    ]
  },
  {
    id: 'sp-clean', n: 'S3', title: 'Cleaning a rabbit in the field', level: 2, mins: 4, species: true,
    body: [
      ['ol', [
        'Confirm it is dead. Gloves on.',
        'Pinch the skin in the middle of the back, cut a small slit across it, put two fingers of each hand in, and pull apart toward the head and the feet. The skin comes off like a glove.',
        'Cut off the head and the feet at the joints.',
        'Pinch the belly skin away from the guts, and open it from the pelvis to the ribs with the blade edge up. Do not cut the gut.',
        'Sweep the guts out. Check the liver now. Keep the heart and liver in a zip bag if they are clean.',
        'Wipe the cavity dry, let it cool in the shade, then bag it and put it on ice.',
        'Game you carry must be identifiable as to species, so leave one furred foot on until you get home.',
        'Put the hide, head, feet and guts in your trash bag and pack them out.'
      ]]
    ]
  }
];

const FIELD_CARDS = [
  { id: 'stop', title: 'Lost? S.T.O.P.', items: ['Stop. Sit down and drink water.', 'Think about how you got here.', 'Observe your map, compass, terrain, light and weather.', 'Plan: retrace with confidence, or stay put and make yourself easy to find. Searchers find people who stay put.'] },
  { id: 'shot', title: 'Before every shot', items: ['Is it legal: species, hours, method, place?', 'Is it the right animal? Cottontail, not jackrabbit.', 'What is behind it? Dirt backstop only for the .22.', 'Where are my partners?', 'Am I sure? If not, pass.'] },
  { id: 'heat', title: 'Heat exhaustion', items: ['Signs: headache, nausea, heavy sweating, dizziness.', 'Stop, get in the shade, drink water, cool the head and neck.', 'If the person is confused or the sweating stops, it is heatstroke. Call 911 and cool them fast.'] },
  { id: 'cold', title: 'Hypothermia', items: ['Signs: shivering, fumbling hands, slurred speech, bad decisions.', 'Get out of wind and wet. Put on dry layers. Insulate from the ground. Eat and drink something warm.'] },
  { id: 'snake', title: 'Rattlesnake bite', items: ['Move away from the snake. Stay calm and call 911.', 'Remove rings and watches. Keep the limb still, at about heart level.', 'Do not cut, suck, ice or put a tourniquet on the bite. Get to a hospital.'] },
  { id: 'bleed', title: 'Severe bleeding', items: ['Call 911.', 'Press hard on the wound with both hands and a cloth.', 'On an arm or leg that will not stop: tourniquet 2 to 3 inches above the wound, tighten until the bleeding stops, and note the time.'] }
];

const LEVELS = [
  { n: 0, name: 'Foundation', focus: 'Hunter ed, safety, regulations, ethics', gates: [
    'Finish AZ hunter ed online', 'Attend the in-person field day', 'Take Ethically Hunting Arizona (bonus point)',
    'Buy your Arizona hunting license', 'Recite the four safety rules from memory'] },
  { n: 1, name: 'Shooter and woodsman', focus: 'Marksmanship, gear, map and compass, survival kit', gates: [
    'Zero the .22 and hit a 2-inch circle at 25 yards from sitting', 'Pattern the 12 gauge at 25 yards', 'Break 25 clays',
    'Build your survival kit', 'Solo day hike with map and compass, trip plan left at home'] },
  { n: 2, name: 'First hunts', focus: 'Cottontail and quail, field care, reading sign', gates: [
    'Log three small game hunts', 'Clean one rabbit or quail in the field', 'Cook a meal from your own harvest'] },
  { n: 3, name: 'Big game, day trips', focus: 'Scouting, shot placement, field dressing, meat care', gates: [
    'Apply in the Arizona draws', 'A deer, javelina or turkey taken ethically, dressed and in the freezer'] },
  { n: 4, name: 'Advanced and backcountry', focus: 'Spot and stalk, multi-day camps, pack-out', gates: [
    'Plan and run a multi-day hunt safely, with a trip plan left at home'] }
];

const CHECKLISTS = [
  { id: 'smallgame', name: 'Small game day hunt', items: [
    'Hunting license on you', 'Shotgun, plus #6 and #7.5 shells', '.22 and ammo', 'Eye and ear protection', 'Blaze orange hat',
    '3 liters of water, plus more in the truck', 'Snack', 'Knife and sharpener', 'Nitrile gloves', 'Zip bags or game bags',
    'Trash bag for rabbit remains', 'Cooler with ice in the truck', 'Warm layer', 'Headlamp', 'Phone charged, plus power bank',
    'Map and compass', 'Whistle', 'First aid kit with tourniquet', 'Tweezers and comb for cholla', 'Trip plan sent'] },
  { id: 'survival', name: 'Survival kit (never leaves the pack)', items: [
    'Whistle and signal mirror', 'Three fire starters plus wet-weather tinder', 'Emergency bivy or space blanket',
    'Tourniquet and small first aid kit', 'Headlamp with spare batteries', 'Map, compass and charged power bank',
    'Water filter or tablets, and a metal cup', 'Knife, cordage and a high-calorie snack', 'Trip plan left with someone at home'] },
  { id: 'truck', name: 'Leaving the truck', items: [
    'Pin the truck in the Field tab', 'Trip plan sent, with a return time', 'Check legal hours for today', 'Wind and weather checked',
    'Load only when you are walking away from the truck', 'Safe zones of fire agreed with partners', 'Water on your body, not just in the truck'] },
  { id: 'after', name: 'After the hunt', items: [
    'Unload and check every gun before it goes in the truck', 'Game on ice', 'Remains bagged and packed out',
    'Tell your contact you are back', 'Log the hunt and the harvest', 'Clean the guns'] }
];

const HOMEWORK = [
  'Break 25 clays at a public range', 'Sign up for hunter ed and book the field day', 'Download the current AZ regulations',
  'Write the four safety rules on a card for your wallet', 'Walk two hours on public land you might hunt, and note any sign',
  'Practice skinning and gutting on a store-bought whole rabbit', 'Put 25 rounds through the .22 at 25 yards from sitting'
];

// Target shooting (checked 2026-12-17). Land status from BLM's surface management map.
const SHOOT_SPOTS = [
  { id: 'sp-redrock', label: 'Red Rock spot (yours)', lat: 32.60089, lon: -111.25289,
    land: 'BLM land, outside Ironwood Forest National Monument',
    note: 'BLM rules apply: no shooting within 150 yards of homes, camps or livestock, and not across a road, trail or wash. Stay on existing roads to get there.' },
  { id: 'sp-redington', label: 'Redington Pass area', lat: 32.3075, lon: -110.6,
    land: 'Coronado National Forest',
    note: 'Dispersed shooting is allowed outside posted closures. The old informal ranges by the road were shut down, so look for a spot with a clear dirt backstop away from the road and trailheads. Check Coronado alerts before you go.' }
];
const SHOOT_RULES = [
  'Use a solid dirt backstop. Never shoot at a skyline, rock face or water.',
  'Bring paper or cardboard targets on a freestanding stand, and pack out targets, casings and trash. No glass, appliances or electronics.',
  'No tracers, steel-core ammo, exploding targets or fireworks. These start wildfires.',
  'No shooting during fire restrictions. Check before every trip.',
  'On BLM land: 150 yards from homes, camps and livestock. Never across a road, trail or wash, and never from a vehicle.',
  'Closed: Ironwood Forest National Monument (red on the map), parts of Sonoran Desert National Monument, state parks, city and county parks, and State Trust land.',
  'Know what is past your target. A rifle bullet can carry more than a mile in open desert.'
];
const SHOOT_LINKS = [
  ['BLM Arizona shooting rules', 'https://www.blm.gov/programs/recreation/arizona/recreational-shooting'],
  ['Coronado NF alerts', 'https://www.fs.usda.gov/alerts/coronado/alerts-notices'],
  ['Arizona fire restrictions', 'https://dffm.az.gov/node/942']
];
const SHOOT_TOWNS = [['Marana', 32.4367, -111.2254], ['Tucson', 32.2226, -110.9747], ['Red Rock', 32.5459, -111.3189]];
// Ironwood Forest NM boundary (BLM NLCS, simplified). Target shooting is closed inside.
const IRONWOOD = [[-111.2871,32.2517],[-111.2871,32.2481],[-111.2701,32.2482],[-111.27,32.23],[-111.2524,32.2337],[-111.2523,32.2192],[-111.4751,32.2161],[-111.4746,32.3717],[-111.4238,32.3679],[-111.4238,32.3752],[-111.4408,32.3752],[-111.4408,32.3788],[-111.4238,32.3788],[-111.4238,32.386],[-111.4408,32.3861],[-111.4408,32.3933],[-111.4746,32.3935],[-111.4746,32.4034],[-111.5094,32.4035],[-111.5249,32.4224],[-111.5099,32.4224],[-111.511,32.4369],[-111.5259,32.4369],[-111.5259,32.4496],[-111.5601,32.4514],[-111.5601,32.4369],[-111.5516,32.4369],[-111.5516,32.4314],[-111.5572,32.4292],[-111.5516,32.43],[-111.5558,32.4224],[-111.6819,32.4196],[-111.6819,32.3744],[-111.7838,32.3744],[-111.7838,32.4195],[-111.7441,32.4195],[-111.7442,32.4631],[-111.7613,32.4631],[-111.7613,32.4776],[-111.7784,32.4776],[-111.7784,32.4849],[-111.787,32.4849],[-111.787,32.4921],[-111.7951,32.4921],[-111.7926,32.6227],[-111.7583,32.6227],[-111.7583,32.6517],[-111.7412,32.6517],[-111.7411,32.6699],[-111.7368,32.6699],[-111.7325,32.659],[-111.7153,32.659],[-111.7154,32.6518],[-111.7025,32.6518],[-111.7025,32.6481],[-111.6939,32.6481],[-111.6939,32.6554],[-111.6896,32.6554],[-111.694,32.6227],[-111.7069,32.6228],[-111.7069,32.6082],[-111.7241,32.6082],[-111.7242,32.5792],[-111.7414,32.5792],[-111.7413,32.5646],[-111.767,32.5647],[-111.767,32.5067],[-111.5692,32.5067],[-111.5692,32.5013],[-111.4665,32.5013],[-111.4664,32.5304],[-111.4494,32.5304],[-111.4494,32.5231],[-111.4366,32.5231],[-111.4237,32.5341],[-111.4023,32.5377],[-111.4023,32.5268],[-111.3895,32.5195],[-111.3895,32.5122],[-111.3766,32.5122],[-111.3766,32.505],[-111.3723,32.505],[-111.3725,32.4657],[-111.3471,32.4656],[-111.3471,32.4366],[-111.3725,32.4366],[-111.3725,32.4221],[-111.3557,32.4221],[-111.3555,32.3796],[-111.3725,32.3786],[-111.3726,32.3496],[-111.3897,32.3496],[-111.3897,32.335],[-111.3683,32.335],[-111.3726,32.3314],[-111.3726,32.3205],[-111.3555,32.3206],[-111.3554,32.3061],[-111.347,32.3061],[-111.347,32.2915],[-111.3554,32.2916],[-111.3554,32.2843],[-111.3512,32.2843],[-111.3512,32.277],[-111.3384,32.277],[-111.3384,32.2625],[-111.287,32.2627],[-111.2871,32.2517]];

// Draft route drawn from USGS satellite imagery (2026-12-17). Land check: BLM (BLM surface management map).
const ROUTE_DRAFTS = [
  { id: 'r-raggedtop', name: 'Ragged Top dawn scouting loop', pace: 1.5, loop: true,
    notes: 'Draft from satellite imagery, so check it in Satellite view and adjust. Park off the dirt road where the brushy wash crosses it, east of Ragged Top. Walk up the wash to the west, about 0.9 mi, then swing south and come back east along the brushy base of the ridge. Listen for quail calling off the roost at first light. Ironwood Forest NM: hunting is allowed, target shooting is not. Stay off private land and away from homes.',
    pts: [[32.45451,-111.45788],[32.45512,-111.45910],[32.45586,-111.46106],[32.45622,-111.46302],[32.45622,-111.46449],[32.45659,-111.46645],[32.45679,-111.46841],[32.45684,-111.46939],[32.45659,-111.47135],[32.45622,-111.47355],
          [32.45292,-111.47184],[32.45316,-111.46816],[32.45341,-111.46449],[32.45292,-111.46082],[32.45194,-111.45763],[32.45132,-111.45567]] }
];
const TILE_LAYERS = {
  topo: { name: 'Topo', url: 'https://basemap.nationalmap.gov/arcgis/rest/services/USGSTopo/MapServer/tile/{z}/{y}/{x}' },
  sat: { name: 'Satellite', url: 'https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/{z}/{y}/{x}' }
};
