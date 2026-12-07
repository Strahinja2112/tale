export { cn } from "cn";

export function minToH(min: number) {
	if (!Number.isFinite(min) || min <= 0) return "0min";
	const hours = Math.floor(min / 60);
	const minutes = Math.floor(min % 60);
	if (!hours) return `${minutes}min`;
	return minutes ? `${hours}h ${minutes}min` : `${hours}h`;
}

export function timeLabel(seconds: number, showHours = false) {
	if (!Number.isFinite(seconds)) return "0:00";
	const whole = Math.floor(seconds);
	const hours = Math.floor(whole / 3600);
	const minutes = Math.floor((whole % 3600) / 60);
	const rest = String(whole % 60).padStart(2, "0");
	return hours || showHours
		? `${hours}:${String(minutes).padStart(2, "0")}:${rest}`
		: `${minutes}:${rest}`;
}
