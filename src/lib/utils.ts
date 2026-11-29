export { cn } from "cn";

export function minToH(min: number) {
	if (!Number.isFinite(min) || min <= 0) return "0min";
	const hours = Math.floor(min / 60);
	const minutes = Math.floor(min % 60);
	if (!hours) return `${minutes}min`;
	return minutes ? `${hours}h ${minutes}min` : `${hours}h`;
}
