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

// Mini-game elements (water-filling interaction on the return_trip scene).
const storyCardElement = document.getElementById("storyCard");
const fillingMinigameElement = document.getElementById("fillingMinigame");
const canFillBarTrack = document.getElementById("canFillBarTrack");
const canFillBarInner = document.getElementById("canFillBar");
const fillPercentElement = document.getElementById("fillPercent");
const canButton = document.getElementById("canBtn");

// Number of taps needed to fill the jerrycan.
const CLICKS_NEEDED = 20;

// Holds the active click listener so we can cleanly remove it when resetting.
let canClickHandler = null;

let isShowingResult = false;
let pendingNextSceneId = null;
const scenes = window.scenes || [];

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
// Once the can is full the mini-game hides itself and the story card appears
// with the normal choices for the return_trip scene.
function startFillingMinigame() {
	let clickCount = 0;

	// Reset the bar and label to empty.
	canFillBarInner.style.height = "0%";
	canFillBarInner.style.background = "var(--cw-blue)";
	fillPercentElement.textContent = "0%";
	canFillBarTrack.setAttribute("aria-valuenow", "0");
	canButton.disabled = false;

	// Remove any leftover listener from a previous run.
	if (canClickHandler) {
		canButton.removeEventListener("click", canClickHandler);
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

			// Short pause so the player sees the full bar, then reveal choices.
			setTimeout(() => {
				fillingMinigameElement.classList.add("hidden");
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

	// For the return_trip scene, hide the story card and show the filling mini-game.
	// Once the player fills the can the mini-game reveals the story card + choices.
	if (currentScene.id === "return_trip") {
		storyCardElement.classList.add("hidden");
		fillingMinigameElement.classList.remove("hidden");
		startFillingMinigame();
	} else {
		storyCardElement.classList.remove("hidden");
		fillingMinigameElement.classList.add("hidden");
	}

	if (currentScene.id === "ending") {
		endingPanelElement.classList.remove("hidden");
		endingSummaryElement.textContent = getEndingSummary();
	} else {
		endingPanelElement.classList.add("hidden");
		endingSummaryElement.textContent = "";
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

	if (gameState.energy <= 0) {
		showGameOver("You had no energy left to continue to your exam.");
		return;
	}

	if (gameState.timeRemaining <= 0) {
		showGameOver("You ran out of time and missed your exam.");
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

choiceOneButton.addEventListener("click", () => {
	handleChoice(0);
});

choiceTwoButton.addEventListener("click", () => {
	handleChoice(1);
});

proceedButton.addEventListener("click", () => {
	proceedAfterResult();
});

initializeGame();
