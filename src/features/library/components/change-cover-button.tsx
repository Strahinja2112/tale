"use client";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { ImageAdd01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { cn } from "cn";
import { useRef, useState } from "react";

export default function ChangeCoverButton({
	hasCover,
	onChangeCover,
	onSaved,
	className,
}: {
	hasCover: boolean;
	onChangeCover: (file: File) => Promise<boolean>;
	onSaved: () => void;
	className?: string;
}) {
	const input = useRef<HTMLInputElement>(null);
	const [saving, setSaving] = useState(false);

	return (
		<>
			<input
				ref={input}
				type="file"
				accept="image/*"
				hidden
				disabled={saving}
				onChange={async (event) => {
					const file = event.currentTarget.files?.[0];
					event.currentTarget.value = "";
					if (!file || saving) return;

					setSaving(true);
					try {
						if (await onChangeCover(file)) onSaved();
					} finally {
						setSaving(false);
					}
				}}
			/>
			<Button
				variant="outline"
				className={cn("min-h-11 rounded-lg", className)}
				isPending={saving}
				onPress={() => input.current?.click()}
			>
				{saving ? (
					<>
						<Spinner
							aria-hidden="true"
							className="motion-reduce:animate-none"
						/>
						Saving cover…
					</>
				) : (
					<>
						<HugeiconsIcon icon={ImageAdd01Icon} className="size-4" />
						{hasCover ? "Change cover image" : "Add cover image"}
					</>
				)}
			</Button>
		</>
	);
}
