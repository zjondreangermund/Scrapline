// Preserve the pre-challenger engine profile; only enable the independent,
// one-shot gearbox clack in actual races (it was previously test-page-only).
export function drivingAudioProfile(profile){return {...profile.audio,gearClick:true};}
