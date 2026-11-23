import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
	return {
		name: "Tale - EPUB reader",
		short_name: "Tale",
		description: "Read your own EPUB books offline.",
		start_url: "/",
		display: "standalone",
		background_color: "#fcfefd",
		theme_color: "#47b68c",
		icons: [
			{ src: "/icon-192.png", sizes: "192x192", type: "image/png" },
			{ src: "/icon-512.png", sizes: "512x512", type: "image/png" },
		],
	};
}
