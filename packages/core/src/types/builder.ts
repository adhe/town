export interface TownComponent {
	id: string
	type: string
	classes: string[]
	attributes?: Record<string, string>
	content?: string
	children?: TownComponent[]
	props?: Record<string, unknown>
}

export interface TownPage {
	id: string
	version: string
	name: string
	components: TownComponent[]
	meta?: {
		title?: string
		description?: string
	}
	createdAt: string
	updatedAt: string
}

export const TOWN_VERSION = '0.0.1'