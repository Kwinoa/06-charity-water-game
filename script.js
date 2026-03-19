const MAX_ENERGY = 100;
const MAX_WATER = 100;
const STARTING_TIME = 360;

// Global state used by every scene and choice.
const gameState = {
	energy: 100,
	waterQuality: 100,
	timeRemaining: STARTING_TIME,
	currentSceneIndex: 0,
	score: 0,
	feedback: ""
};

const sceneHeadingElement = document.getElementById("sceneHeading");
const sceneTextElement = document.getElementById("sceneText");
const feedbackTextElement = document.getElementById("feedbackText");
const homeScreenElement = document.getElementById("homeScreen");
const gameScreenElement = document.getElementById("gameScreen");
const easyButton = document.getElementById("easyBtn");
const mediumButton = document.getElementById("mediumBtn");
const hardButton = document.getElementById("hardBtn");

const choiceOneButton = document.getElementById("choiceOneBtn");
const choiceTwoButton = document.getElementById("choiceTwoBtn");
const proceedButton = document.getElementById("proceedBtn");
const restartButton = document.getElementById("restartBtn");

const scoreBadgeElement = document.getElementById("scoreBadge");
const waterValueElement = document.getElementById("waterValue");
const energyValueElement = document.getElementById("energyValue");
const timeValueElement = document.getElementById("timeValue");
const waterFillElement = document.getElementById("waterFill");
const energyFillElement = document.getElementById("energyFill");
const timeFillElement = document.getElementById("timeFill");

const endingPanelElement = document.getElementById("endingPanel");
const endingSummaryElement = document.getElementById("endingSummary");

// Minigame elements (water-filling interaction on the return_trip scene).
const storyCardElement = document.getElementById("storyCard");

// Number of taps needed to fill the jerrycan.
const CLICKS_NEEDED = 20;

// Holds the active click listener so we can cleanly remove it when resetting.
let canClickHandler = null;
let fillingMinigameElement = null;

let isShowingResult = false;
let pendingNextSceneId = null;
let selectedDifficulty = "";
const baseScenes = window.scenes || [];
let scenes = [];

const difficultyRules = {
	easy: {
		minTimeToGraduate: 0,
		minWaterToStayHealthy: 0,
		minEnergyToStayHealthy: 0
	},
	medium: {
		minTimeToGraduate: 120,
		minWaterToStayHealthy: 35,
		minEnergyToStayHealthy: 25
	},
	hard: {
		minTimeToGraduate: 180,
		minWaterToStayHealthy: 45,
		minEnergyToStayHealthy: 35
	}
};

const extraScenes = {
	market_delay: {
		id: "market_delay",
		title: "Market Road Delay",
		text: "A delivery truck has blocked the narrow market road. Students and water carriers are squeezing through one by one. You can wait safely in line or try a rough side path through thorn bushes.",
		choices: [
			{
				text: "Wait patiently in line.",
				consequence: (state) => {
					updateTime(state, -25);
					updateEnergy(state, -6);
					updateScore(state, 8);
					return "You wait your turn and avoid injury, but the delay costs you precious study time.";
				},
				nextSceneId: "study_group"
			},
			{
				text: "Take the thorny side path.",
				consequence: (state) => {
					updateTime(state, -12);
					updateEnergy(state, -14);
					updateWater(state, -6);
					updateScore(state, 7);
					return "You move faster, but the uneven ground drains your strength and some water spills.";
				},
				nextSceneId: "study_group"
			}
		]
	},
	meal_choice: {
		id: "meal_choice",
		title: "Food or Fast Revision",
		text: "At home, your stomach growls. You can eat a proper meal before studying, or skip food to save time and jump straight into your notes.",
		choices: [
			{
				text: "Eat first, then study.",
				consequence: (state) => {
					updateTime(state, -20);
					updateEnergy(state, 10);
					updateScore(state, 10);
					return "You lose some minutes, but food gives your body the fuel to keep going.";
				},
				nextSceneId: "final_push"
			},
			{
				text: "Skip food and revise now.",
				consequence: (state) => {
					updateTime(state, -5);
					updateEnergy(state, -12);
					updateScore(state, 11);
					return "You gain extra revision time now, but your body starts to run on empty.";
				},
				nextSceneId: "final_push"
			}
		]
	},
	clinic_stop: {
		id: "clinic_stop",
		title: "Unexpected Clinic Stop",
		text: "Your little brother starts coughing hard on the way. The clinic is nearby, but stopping means losing more time before the exam.",
		choices: [
			{
				text: "Stop at the clinic quickly.",
				consequence: (state) => {
					updateTime(state, -28);
					updateEnergy(state, -6);
					updateScore(state, 12);
					return "You stop for basic care and leave with peace of mind, but your schedule tightens.";
				},
				nextSceneId: "ending"
			},
			{
				text: "Keep going and monitor at home.",
				consequence: (state) => {
					updateTime(state, -10);
					updateEnergy(state, -10);
					updateScore(state, 8);
					return "You save time, but the stress follows you and your concentration drops.";
				},
				nextSceneId: "ending"
			}
		]
	}
};

function cloneScene(scene) {
	return {
		...scene,
		choices: scene.choices.map((choice) => ({ ...choice }))
	};
}

function rerouteScene(sceneMap, sceneId, nextSceneId) {
	const targetScene = sceneMap.get(sceneId);

	if (!targetScene) {
		return;
	}

	targetScene.choices.forEach((choice) => {
		choice.nextSceneId = nextSceneId;
	});
}

function buildScenesForDifficulty(level) {
	const normalizedLevel = difficultyRules[level] ? level : "easy";
	const builtScenes = baseScenes.map(cloneScene);

	if (normalizedLevel === "easy") {
		return builtScenes;
	}

	const sceneMap = new Map();
	builtScenes.forEach((scene) => {
		sceneMap.set(scene.id, scene);
	});

	const mediumExtras = [cloneScene(extraScenes.market_delay), cloneScene(extraScenes.meal_choice)];
	rerouteScene(sceneMap, "village_path", "market_delay");
	mediumExtras[0].choices.forEach((choice) => {
		choice.nextSceneId = "meal_choice";
	});
	mediumExtras[1].choices.forEach((choice) => {
		choice.nextSceneId = "study_group";
	});
	builtScenes.push(...mediumExtras);

	if (normalizedLevel === "hard") {
		const hardExtra = cloneScene(extraScenes.clinic_stop);
		rerouteScene(sceneMap, "final_push", "clinic_stop");
		hardExtra.choices.forEach((choice) => {
			choice.nextSceneId = "ending";
		});
		builtScenes.push(hardExtra);
	}

	return builtScenes;
}

function getDifficultyRule() {
	return difficultyRules[selectedDifficulty] || difficultyRules.easy;
}

function getFailureReason() {
	if (gameState.energy <= 0) {
		return "You ran out of energy and became too sick to continue school this term.";
	}

	if (gameState.timeRemaining <= 0) {
		return "You ran out of time and missed your exam, so you could not graduate this year.";
	}

	const activeRule = getDifficultyRule();

	if (selectedDifficulty !== "easy" && gameState.timeRemaining < activeRule.minTimeToGraduate) {
		return "You lost too much time managing water needs and could not reach the graduation requirements.";
	}

	if (selectedDifficulty !== "easy" && gameState.waterQuality < activeRule.minWaterToStayHealthy) {
		return "Your water quality dropped too low, and water-related illness kept you out of class.";
	}

	if (selectedDifficulty !== "easy" && gameState.energy < activeRule.minEnergyToStayHealthy) {
		return "Your energy dropped too low, and you became too sick and exhausted to keep up with school.";
	}

	return "";
}

function clamp(value, min, max) {
	return Math.min(Math.max(value, min), max);
}

function updateEnergy(state, amount) {
	state.energy = clamp(state.energy + amount, 0, MAX_ENERGY);
}

function updateWater(state, amount) {
	state.waterQuality = clamp(state.waterQuality + amount, 0, MAX_WATER);
}

function updateTime(state, amount) {
	state.timeRemaining = clamp(state.timeRemaining + amount, 0, STARTING_TIME);
}

function updateScore(state, amount) {
	state.score = Math.max(0, state.score + amount);
}

function findSceneIndexById(sceneId) {
	return scenes.findIndex((scene) => scene.id === sceneId);
}

function updateStats() {
	const waterPercent = (gameState.waterQuality / MAX_WATER) * 100;
	const energyPercent = (gameState.energy / MAX_ENERGY) * 100;
	const timePercent = (gameState.timeRemaining / STARTING_TIME) * 100;

	scoreBadgeElement.textContent = `+${gameState.score} points`;
	waterValueElement.textContent = `${gameState.waterQuality}`;
	energyValueElement.textContent = `${gameState.energy}`;
	timeValueElement.textContent = `${gameState.timeRemaining} min`;

	waterFillElement.style.width = `${waterPercent}%`;
	energyFillElement.style.width = `${energyPercent}%`;
	timeFillElement.style.width = `${timePercent}%`;

	waterFillElement.parentElement.setAttribute("aria-valuenow", `${gameState.waterQuality}`);
	energyFillElement.parentElement.setAttribute("aria-valuenow", `${gameState.energy}`);
	timeFillElement.parentElement.setAttribute("aria-valuenow", `${gameState.timeRemaining}`);
}

function getSnapshot(state) {
	return {
		energy: state.energy,
		waterQuality: state.waterQuality,
		timeRemaining: state.timeRemaining,
		score: state.score
	};
}

function formatDelta(label, amount, unit) {
	if (amount === 0) {
		return `${label} 0${unit}`;
	}

	const sign = amount > 0 ? "+" : "";
	return `${label} ${sign}${amount}${unit}`;
}

function buildStatImpactText(before, after) {
	const waterDelta = after.waterQuality - before.waterQuality;
	const energyDelta = after.energy - before.energy;
	const timeDelta = after.timeRemaining - before.timeRemaining;
	const scoreDelta = after.score - before.score;

	const impacts = [
		formatDelta("Water", waterDelta, ""),
		formatDelta("Energy", energyDelta, ""),
		formatDelta("Time", timeDelta, " min"),
		formatDelta("Score", scoreDelta, "")
	];

	return `Impact: ${impacts.join(" | ")}`;
}

function setChoiceButtonsDisabled(isDisabled) {
    choiceOneButton.disabled = isDisabled;
    choiceTwoButton.disabled = isDisabled;
    if(isDisabled){
        choiceOneButton.classList.add("hidden");
        choiceTwoButton.classList.add("hidden");
    }else {
        choiceOneButton.classList.remove("hidden");
        choiceTwoButton.classList.remove("hidden");
    }
}

// Shows the water-filling mini-game and waits for the player to tap the can.
// Once the can is full the mini-game is removed from the DOM and the story card
// reappears with the normal choices for the return_trip scene.
function startFillingMinigame() {
	let clickCount = 0;

	// Create the minigame container element
	fillingMinigameElement = document.createElement("section");
	fillingMinigameElement.className = "filling-minigame";
	fillingMinigameElement.setAttribute("aria-label", "Water collection mini-game");

	// Build the minigame HTML structure
	fillingMinigameElement.innerHTML = `
		<h2 class="filling-title">The Walk Home Begins</h2>
		<p class="filling-hint">Tap the jerrycan to fill it up!</p>
		<div class="filling-layout">
			<div id="canFillBarTrack" class="fill-bar-track" role="progressbar" aria-label="Jerrycan fill level" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
				<div id="canFillBar" class="fill-bar-inner"></div>
				<span id="fillPercent" class="fill-percent">0%</span>
			</div>
			<button id="canBtn" class="can-btn" type="button" aria-label="Tap to fill the jerrycan">
				<img src="img/water-can-transparent.png" alt="Water jerrycan" class="can-img">
			</button>
		</div>
	`;

	// Get references to the elements within the minigame
	const canFillBarTrack = fillingMinigameElement.querySelector("#canFillBarTrack");
	const canFillBarInner = fillingMinigameElement.querySelector("#canFillBar");
	const fillPercentElement = fillingMinigameElement.querySelector("#fillPercent");
	const canButton = fillingMinigameElement.querySelector("#canBtn");

	// Hide the story card and add the minigame to the DOM
	storyCardElement.classList.add("hidden");
	const phoneFrame = document.querySelector(".phone-frame");
	phoneFrame.insertBefore(fillingMinigameElement, storyCardElement);

	// Set the button to be active
	canButton.disabled = false;

	// Remove any leftover listener from a previous run.
	if (canClickHandler) {
		// This shouldn't happen, but safety first
		canClickHandler = null;
	}

	canClickHandler = function () {
		clickCount++;
		const percent = Math.min(Math.round((clickCount / CLICKS_NEEDED) * 100), 100);

		// Update the vertical progress bar.
		canFillBarInner.style.height = `${percent}%`;
		fillPercentElement.textContent = `${percent}%`;
		canFillBarTrack.setAttribute("aria-valuenow", `${percent}`);

		// Trigger the tap animation by removing then re-adding the class.
		// Removing first ensures the animation restarts on every click.
		canButton.classList.remove("tapping");
		void canButton.offsetWidth; // force the browser to notice the class removal
		canButton.classList.add("tapping");

		if (clickCount >= CLICKS_NEEDED) {
			// Can is full — turn the bar green and disable further clicks.
			canFillBarInner.style.background = "var(--cw-green)";
			fillPercentElement.textContent = "Full!";
			canButton.disabled = true;
			canButton.removeEventListener("click", canClickHandler);
			canClickHandler = null;

			// Short pause so the player sees the full bar, then remove the minigame
			// and show the story card again.
			setTimeout(() => {
				// Remove the minigame element from the DOM entirely
				fillingMinigameElement.remove();
				fillingMinigameElement = null;

				// Show the story card and reset its display
				storyCardElement.classList.remove("hidden");
			}, 700);
		}
	};

	canButton.addEventListener("click", canClickHandler);
}

function renderScene() {
	const currentScene = scenes[gameState.currentSceneIndex];

	if (!currentScene) {
		sceneHeadingElement.textContent = "Scene Missing";
		sceneTextElement.textContent = "We could not load the next scene.";
		feedbackTextElement.textContent = "Please restart.";
		setChoiceButtonsDisabled(true);
		return;
	}

	sceneHeadingElement.textContent = currentScene.title;
	sceneTextElement.textContent = currentScene.text;
	feedbackTextElement.classList.add("hidden");

	choiceOneButton.textContent = currentScene.choices[0].text;
	choiceTwoButton.textContent = currentScene.choices[1].text;

	setChoiceButtonsDisabled(false);
	proceedButton.classList.add("hidden");
	pendingNextSceneId = null;

	// For the return_trip scene, trigger the filling mini-game dynamically.
	// Once the player fills the can, the minigame is removed from the DOM
	// and the story card reappears with the normal choices.
	if (currentScene.id === "return_trip") {
		storyCardElement.classList.add("hidden");
		startFillingMinigame();
	} else {
		storyCardElement.classList.remove("hidden");
	}

	if (currentScene.id === "ending") {
		endingPanelElement.classList.remove("hidden");
		endingSummaryElement.textContent = getEndingSummary();
		restartButton.classList.add("hidden");
	} else {
		endingPanelElement.classList.add("hidden");
		endingSummaryElement.textContent = "";
		restartButton.classList.add("hidden");
	}

	updateStats();
}

function showGameOver(reason) {
	isShowingResult = false;
	pendingNextSceneId = null;
	proceedButton.classList.add("hidden");

	sceneHeadingElement.textContent = "Game Over";
	sceneTextElement.textContent = reason;
	feedbackTextElement.textContent = "Restart to try another strategy.";

	endingPanelElement.classList.remove("hidden");
	endingSummaryElement.textContent = getEndingSummary();
	restartButton.classList.remove("hidden");

	setChoiceButtonsDisabled(true);
	updateStats();
}

function getEndingSummary() {
	return `Water quality: ${gameState.waterQuality}, Energy: ${gameState.energy}, Time left: ${gameState.timeRemaining} min, Score: ${gameState.score}.`;
}

function handleChoice(choiceIndex) {
	if (isShowingResult) {
		return;
	}

	const currentScene = scenes[gameState.currentSceneIndex];
	const selectedChoice = currentScene.choices[choiceIndex];
	const stateBeforeChoice = getSnapshot(gameState);

	gameState.feedback = selectedChoice.consequence(gameState);
	const stateAfterChoice = getSnapshot(gameState);

	// Show immediate stat changes before moving to the next scene.
	updateStats();
	sceneHeadingElement.textContent = "Choice Result";
	sceneTextElement.textContent = gameState.feedback;
	feedbackTextElement.textContent = buildStatImpactText(stateBeforeChoice, stateAfterChoice);
	feedbackTextElement.classList.remove("hidden");

    setChoiceButtonsDisabled(true);
	isShowingResult = true;
	pendingNextSceneId = selectedChoice.nextSceneId;
	proceedButton.classList.remove("hidden");
}

function proceedAfterResult() {
	if (!isShowingResult) {
		return;
	}

	isShowingResult = false;
	proceedButton.classList.add("hidden");

	if (pendingNextSceneId === "home") {
		returnToHomeScreen();
		return;
	}

	if (pendingNextSceneId === "restart") {
		restartCurrentDifficulty();
		return;
	}

	const failureReason = getFailureReason();

	if (failureReason) {
		showGameOver(failureReason);
		return;
	}

	const nextSceneIndex = findSceneIndexById(pendingNextSceneId);

	if (nextSceneIndex === -1) {
		showGameOver("The next scene could not be found.");
		return;
	}

	gameState.currentSceneIndex = nextSceneIndex;
	renderScene();
}

function resetGame(state) {
	state.energy = 100;
	state.waterQuality = 100;
	state.timeRemaining = STARTING_TIME;
	state.currentSceneIndex = 0;
	state.score = 0;
	state.feedback = "A new day begins.";
}

function returnToHomeScreen() {
	resetGame(gameState);
	isShowingResult = false;
	pendingNextSceneId = null;
	proceedButton.classList.add("hidden");
	endingPanelElement.classList.add("hidden");
	endingSummaryElement.textContent = "";
	restartButton.classList.add("hidden");
	homeScreenElement.classList.remove("hidden");
	gameScreenElement.classList.add("hidden");
}

function restartCurrentDifficulty() {
	resetGame(gameState);
	scenes = buildScenesForDifficulty(selectedDifficulty);
	initializeGame();
}

function initializeGame() {
	if (!Array.isArray(scenes) || scenes.length === 0) {
		sceneHeadingElement.textContent = "Scene Missing";
		sceneTextElement.textContent = "No scenes were loaded. Check scenes.js.";
		feedbackTextElement.textContent = "";
		setChoiceButtonsDisabled(true);
		proceedButton.classList.add("hidden");
		return;
	}

	// Always start from the intro id when available.
	const introSceneIndex = findSceneIndexById("intro");
	gameState.currentSceneIndex = introSceneIndex >= 0 ? introSceneIndex : 0;
	gameState.feedback = "";
	renderScene();
}

function startGameFromHome(difficultyLevel) {
	selectedDifficulty = difficultyLevel;
	scenes = buildScenesForDifficulty(selectedDifficulty);

	// Show the game screen only after a difficulty is selected.
	homeScreenElement.classList.add("hidden");
	gameScreenElement.classList.remove("hidden");
	initializeGame();
}

choiceOneButton.addEventListener("click", () => {
	handleChoice(0);
});

choiceTwoButton.addEventListener("click", () => {
	handleChoice(1);
});

proceedButton.addEventListener("click", () => {
	proceedAfterResult();
});

restartButton.addEventListener("click", () => {
	returnToHomeScreen();
});

easyButton.addEventListener("click", () => {
	startGameFromHome("easy");
});

mediumButton.addEventListener("click", () => {
	startGameFromHome("medium");
});

hardButton.addEventListener("click", () => {
	startGameFromHome("hard");
});
