import { difficultyForIndex, makeQuestion } from "./helpers.js";

const topics = [
  ["friendship", "Friendship"],
  ["teen-life", "Teen Life"],
  ["in-the-kitchen", "In The Kitchen"],
  ["on-the-phone", "On The Phone"],
  ["the-internet", "The Internet"],
  ["adventures", "Adventures"],
  ["tourism", "Tourism"],
  ["chores", "Chores"],
  ["science", "Science"],
  ["natural-forces", "Natural Forces"],
];

const templates = {
  Friendship: [
    ["A good friend should be ----.", "honest", ["boiling", "crowded", "salty"], "Honest means truthful, which is a key quality of a good friend."],
    ["Complete the dialogue: A: Would you like to come to my party? B: ----", "Sure, I'd love to.", ["I am boiling water.", "It is a disaster.", "Click the icon."], "The answer accepts an invitation politely."],
    ["Which word means 'to count on someone'?", "trust", ["slice", "upload", "rescue"], "Trust means believing that someone is reliable."],
    ["'Buddy' is closest in meaning to ----.", "friend", ["storm", "recipe", "screen"], "Buddy is an informal word for friend."],
    ["Which sentence refuses an invitation politely?", "Sorry, I can't. I have a plan.", ["Yes, sounds great!", "I love parties.", "See you there!"], "The sentence gives a polite reason for not accepting."],
  ],
  "Teen Life": [
    ["Teenagers usually ---- after school to relax.", "hang out", ["boil", "download", "shake"], "Hang out means spending time socially."],
    ["Which activity is a daily routine?", "brushing teeth", ["an earthquake", "a volcano", "a planet"], "Brushing teeth is a routine activity."],
    ["Complete: I prefer cycling ---- watching TV.", "to", ["than", "from", "with"], "Prefer is used with 'to' in this pattern."],
    ["'I can't stand loud music.' means ----.", "I dislike loud music.", ["I love loud music.", "I play music.", "I download music."], "Can't stand means strongly dislike."],
    ["Which word is about free time?", "hobby", ["password", "ingredient", "flood"], "A hobby is an activity done in free time."],
  ],
  "In The Kitchen": [
    ["Before you fry potatoes, you should ---- them.", "slice", ["invite", "rescue", "charge"], "Slice means cutting into thin pieces."],
    ["Which one is an ingredient?", "flour", ["screen", "storm", "helmet"], "Flour is used in cooking."],
    ["Complete: ---- the eggs and add some milk.", "Beat", ["Download", "Trust", "Climb"], "Beat is a cooking verb used with eggs."],
    ["A recipe tells us ----.", "how to cook a dish", ["how to call a friend", "how to make a website", "how to predict weather"], "Recipes explain steps for cooking."],
    ["Which kitchen tool is used for cutting?", "knife", ["modem", "tent", "compass"], "A knife is a cutting tool."],
  ],
  "On The Phone": [
    ["Complete: Can I ---- a message?", "leave", ["boil", "slice", "climb"], "Leave a message is a phone expression."],
    ["'Hold on, please.' means ----.", "wait a moment", ["hang up now", "cook it", "delete it"], "Hold on means wait."],
    ["Which one is used to communicate?", "smartphone", ["frying pan", "earthquake", "helmet"], "A smartphone is a communication device."],
    ["Complete: The line is busy. I will call you ----.", "later", ["yesterday", "salty", "careful"], "Later fits the phone conversation."],
    ["'Hang up' means ----.", "end a phone call", ["start cooking", "open a map", "mix flour"], "Hang up means ending the call."],
  ],
  "The Internet": [
    ["A strong password should be ----.", "hard to guess", ["your name only", "1234", "very short"], "Strong passwords are difficult to guess."],
    ["Which word means putting a file on the internet?", "upload", ["slice", "boil", "rescue"], "Upload means sending data to the internet."],
    ["Complete: You should not share personal ---- online.", "information", ["spoon", "helmet", "storm"], "Personal information should be kept safe."],
    ["Which one is a social media action?", "comment", ["fry", "evacuate", "stir"], "Commenting is an online action."],
    ["'Search engine' helps us ----.", "find information", ["cook pasta", "measure pressure", "clean rooms"], "Search engines help users find information online."],
  ],
  Adventures: [
    ["Which activity is adventurous?", "rock climbing", ["setting the table", "boiling eggs", "sending an email"], "Rock climbing is an adventure sport."],
    ["A person who likes danger is ----.", "adventurous", ["boiled", "crowded", "digital"], "Adventurous describes someone who enjoys exciting risks."],
    ["Complete: You should wear a ---- while rafting.", "helmet", ["fork", "password", "flour"], "A helmet protects your head in risky sports."],
    ["'Caving' means exploring ----.", "caves", ["websites", "recipes", "phone calls"], "Caving is exploring caves."],
    ["Which one is safety equipment?", "rope", ["sugar", "screen", "message"], "A rope can be safety equipment in adventure sports."],
  ],
  Tourism: [
    ["A tourist visits ----.", "historical places", ["only homework", "only passwords", "only chores"], "Tourists often visit historical and natural places."],
    ["Complete: We stayed at a comfortable ----.", "hotel", ["helmet", "flour", "storm"], "Hotel is a place where tourists stay."],
    ["Which word means 'very old and important'?", "ancient", ["salty", "busy", "online"], "Ancient means from a very old time."],
    ["A brochure gives ----.", "information about a place", ["a cooking smell", "a phone battery", "a natural disaster"], "Brochures introduce places and services."],
    ["Which sentence asks about accommodation?", "Where can we stay?", ["How do we slice it?", "What is your password?", "Can you sweep the floor?"], "Accommodation means a place to stay."],
  ],
  Chores: [
    ["Which one is a household chore?", "taking out the garbage", ["rock climbing", "uploading a photo", "visiting a museum"], "Taking out the garbage is a home responsibility."],
    ["Complete: I am responsible for ---- my room.", "tidying", ["boiling", "commenting", "rafting"], "Tidying a room is a chore."],
    ["'Set the table' means ----.", "prepare the table for a meal", ["open a website", "call a friend", "climb a mountain"], "Setting the table is preparing it before eating."],
    ["Which chore uses a vacuum cleaner?", "cleaning the floor", ["slicing onions", "sending messages", "checking weather"], "A vacuum cleaner is used for floors."],
    ["A fair chore plan should be ----.", "shared by family members", ["done by one person always", "ignored", "secret"], "Sharing chores makes responsibilities fair."],
  ],
  Science: [
    ["A scientist does ----.", "experiments", ["chores only", "phone calls only", "tourist trips only"], "Scientists test ideas through experiments."],
    ["Which word means a possible explanation?", "hypothesis", ["ingredient", "invitation", "garbage"], "A hypothesis is a testable explanation."],
    ["Complete: Marie Curie discovered ----.", "radium", ["pizza", "password", "rafting"], "Marie Curie is known for work on radioactivity and radium."],
    ["A lab is a place for ----.", "scientific studies", ["sleeping in hotels", "watching storms only", "setting tables"], "Laboratories are used for scientific work."],
    ["Which one is about invention?", "discovering a new device", ["washing dishes", "refusing an invitation", "booking a hotel"], "Invention is creating something new."],
  ],
  "Natural Forces": [
    ["Which one is a natural disaster?", "earthquake", ["password", "recipe", "message"], "Earthquake is a natural disaster."],
    ["A flood happens when ----.", "water covers normally dry land", ["a phone rings", "eggs are beaten", "a table is set"], "Flood means water spreads over land."],
    ["People should prepare an emergency ----.", "kit", ["cake", "comment", "brochure"], "An emergency kit helps during disasters."],
    ["Which one is related to weather?", "storm", ["knife", "flour", "buddy"], "Storm is a severe weather event."],
    ["'Evacuate' means ----.", "leave a dangerous place", ["slice vegetables", "trust a friend", "book a room"], "Evacuate means moving away from danger."],
  ],
};

let globalIndex = 0;
export const englishQuestions = topics.flatMap(([topicId, topic]) =>
  Array.from({ length: 10 }, (_, localIndex) => {
    const [stem, answer, wrongs, explanation] = templates[topic][localIndex % templates[topic].length];
    const serial = globalIndex++;
    return makeQuestion({
      id: `ingilizce-${String(serial + 1).padStart(3, "0")}`,
      lesson: "İngilizce",
      topicId,
      topic,
      difficulty: difficultyForIndex(serial),
      questionText: `${stem} (${topic} unit ${localIndex + 1})`,
      options: [answer, ...wrongs],
      correctAnswer: answer,
      explanation,
    });
  }),
);
