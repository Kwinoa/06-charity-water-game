// Scene data is separated from game engine logic for easier editing.
window.scenes = [
	{
		id: "intro",
		title: "Before Sunrise",
		text: "It is 5:00 AM. Your exam starts in six hours. Before the sun is even up, your younger sister tugs at your sleeve — the jerrycan is empty. The nearest safe spring is 6km away, uphill. The stream behind the market is closer, but the smell of runoff has been getting worse all week. You lace up your shoes and think about your options.",
		choices: [
			{
				text: "Walk the 6km to the safe spring.",
				consequence: (state) => {
					updateEnergy(state, -16);
					updateWater(state, 0);
					updateTime(state, -60);
					updateScore(state, 15);
					return "The walk is long and the path is steep, but the spring water is clear and cool. Your family will drink well today — even if you left behind an hour of revision.";
				},
				nextSceneId: "queue"
			},
			{
				text: "Use the closer market stream.",
				consequence: (state) => {
					updateEnergy(state, -8);
					updateWater(state, -25);
					updateTime(state, -25);
					updateScore(state, 8);
					return "You saved almost forty minutes, but the water has a faint grey tint. You try not to think too hard about where it comes from.";
				},
				nextSceneId: "queue"
			}
		]
	},
	{
		id: "queue",
		title: "At the Water Point",
		text: "You arrive at the collection point and find two queues. The left line moves toward a covered tap with a charity: water filter sticker on the side — clean, certified, slow. The right line is short, almost empty. The man filling up there lets the murky water slosh into his container without blinking. You check your watch. Every minute in this line is a minute you are not studying.",
		choices: [
			{
				text: "Wait in the clean water line.",
				consequence: (state) => {
					updateEnergy(state, -11);
					updateWater(state, 10);
					updateTime(state, -50);
					updateScore(state, 16);
					return "You wait nearly an hour shifting weight from foot to foot. When you finally reach the tap, the water runs crystal clear into your jerrycan. Worth it — but your exam clock is ticking.";
				},
				nextSceneId: "return_trip"
			},
			{
				text: "Fill from the faster, cloudy line.",
				consequence: (state) => {
					updateEnergy(state, -6);
					updateWater(state, -35);
					updateTime(state, -18);
					updateScore(state, 6);
					return "You are done in eighteen minutes and already walking home. The water looks like weak tea. You tell yourself it will probably be fine.";
				},
				nextSceneId: "return_trip"
			}
		]
	},
	{
		id: "return_trip",
		title: "The Long Walk Back",
		text: "A full jerrycan weighs about 20kg. You hoist it onto your back and start the return walk just as the morning heat begins to build. Your shoulders ache. Up ahead you can see the shortcut — a steep rocky path that shaves fifteen minutes off the journey but risks a stumble. The safe road winds through the valley, longer but flat.",
		choices: [
			{
				text: "Take the safe road home.",
				consequence: (state) => {
					updateEnergy(state, -10);
					updateTime(state, -35);
					updateScore(state, 10);
					return "You take it slow and steady. The jerrycan arrives full, not a drop spilled. Your back is sore but your head is still clear.";
				},
				nextSceneId: "village_path"
			},
			{
				text: "Push through the rocky shortcut.",
				consequence: (state) => {
					updateEnergy(state, -22);
					updateWater(state, -10);
					updateTime(state, -18);
					updateScore(state, 9);
					return "You scramble up the rocks and make good time, but you slip on loose gravel. You catch yourself — barely — and some water sloshes out of the can. You arrive home shaking and winded.";
				},
				nextSceneId: "village_path"
			}
		]
	},
	{
		id: "village_path",
		title: "A Familiar Face",
		text: "You pass through the village centre and spot your neighbour, Amara. She is elderly and her own jerrycan sits empty beside her. She looks exhausted. She needs someone to fetch water for her, but her home is in the opposite direction from yours, and you are already running behind. She gives you a look that says she already knows the answer.",
		choices: [
			{
				text: "Help Amara fetch her water.",
				consequence: (state) => {
					updateEnergy(state, -14);
					updateTime(state, -40);
					updateScore(state, 18);
					return "You double back to the tap and carry a second load to Amara's door. She thanks you quietly. You have lost forty minutes and your legs feel like lead, but you walk away feeling like yourself.";
				},
				nextSceneId: "study_group"
			},
			{
				text: "Apologise and keep walking home.",
				consequence: (state) => {
					updateEnergy(state, 0);
					updateTime(state, 0);
					updateScore(state, 5);
					return "You mouth the words 'I'm sorry' and keep moving. She nods — she understands. The guilt sits in your chest the whole way home.";
				},
				nextSceneId: "study_group"
			}
		]
	},
	{
		id: "study_group",
		title: "Classmates at the Gate",
		text: "You reach your front gate and hear voices inside. Three classmates are sitting in your yard with their notes spread out, doing a group revision session. They wave you over. 'We saved you a spot,' one calls out. You could drop the jerrycan and join them for a while — their notes are good — or go inside, drop everything, and prepare alone in peace.",
		choices: [
			{
				text: "Join the study group for a while.",
				consequence: (state) => {
					updateEnergy(state, -8);
					updateTime(state, -30);
					updateScore(state, 14);
					return "You put the can down and join them for thirty minutes. You cover two topics you had missed and feel sharper — but the clock has moved on, and you still need to eat.";
				},
				nextSceneId: "final_push"
			},
			{
				text: "Go inside and study alone.",
				consequence: (state) => {
					updateEnergy(state, 6);
					updateTime(state, -10);
					updateScore(state, 10);
					return "You go inside, eat quickly, and open your notes in the quiet of your room. The focus feels good. You work through the material at your own pace.";
				},
				nextSceneId: "final_push"
			}
		]
	},
	{
		id: "final_push",
		title: "The Final Hour",
		text: "One hour until the exam. Your bag is packed, your notes are on the table, and exhaustion is starting to settle into your shoulders like something heavy. You could power through and squeeze in more revision, or lie down for twenty minutes and go into that exam hall with a clearer head. You have done this before. You know how both choices feel.",
		choices: [
			{
				text: "Keep revising until you have to leave.",
				consequence: (state) => {
					updateEnergy(state, -18);
					updateTime(state, -40);
					updateScore(state, 20);
					return "You grind through the last chapter, pen moving fast. By the time you leave, your hand is cramping and your eyes sting — but the material is in your head.";
				},
				nextSceneId: "ending"
			},
			{
				text: "Rest for twenty minutes, then head out.",
				consequence: (state) => {
					updateEnergy(state, 10);
					updateTime(state, -35);
					updateScore(state, 12);
					return "You set a timer and close your eyes. When the alarm goes off, you feel almost human again. You grab your bag and walk to school with steady legs.";
				},
				nextSceneId: "ending"
			}
		]
	},
	{
		id: "ending",
		title: "The End",
		text: "The exam hall empties. You walk out into the afternoon sun, uncertain about your score but certain about one thing: this morning cost you more than it should have. In the game, you lost a few hours. In real life, millions of students lose years — one water walk at a time.",
		choices: [
			{
				text: "Play again with a different path.",
				consequence: (state) => {
					resetGame(state);
					return "A new day begins.";
				},
				nextSceneId: "intro"
			},
			{
				text: "Try to beat your score.",
				consequence: (state) => {
					resetGame(state);
					return "Can you make better choices this time?";
				},
				nextSceneId: "intro"
			}
		]
	}
];
