import {DAM_APPROACH} from './planning/mountain-dam-geography.js';
import {ASTRA_PEAK,planAstraShoulder,createAstraPeakProfile,astraMapTrail,astraMapContours} from './astra-peak-geography.js';
import {createAstraSnowfall,createAstraShoulderVisual} from './astra-peak-visual.js';
import {waitForStartupPaint} from './startup-yield.js';
import {retainedTravelFloor,regionalFallbackZone} from './travel-ground.js';
import {createHarvestTrunkRoad,HARVEST_TRUNK_GATE} from './harvest-trunk-road.js';
import {createSylvanEastRail} from './sylvan-east-rail.js';
import {activateWestSylvanThrough} from './west-sylvan-through.js';
import {activateCapitalWestThrough} from './capital-west-through.js';
import {createSunsetCargoHarbour} from './sunset-cargo-harbour.js';
import {createSunsetLogisticsCity} from './sunset-logistics-city.js';
import {createRegionalHotel,CORAL_HOTEL} from './regional-hotel.js';
import {CORAL_OVERLOOK} from './coral-coastal-access.js';
import {HARVEST_VILLAGE,HARVEST_WALK_PATHS,namedHarvestDestination,inHarvestVillage} from './harvest-village-site.js';
import {createRegionalShuttle,createSatelliteRail,createRegionalInterchange,combineRegionalShuttles} from './regional-shuttle.js';
import {upgradeRegionalRailcars} from './regional-railcar-visual.js';
import {createMountainRail} from './mountain-rail.js';
import {createEastRailCorridor} from './east-rail-corridor.js';
import {createSandstoneRail} from './sandstone-rail.js';
import {createEastReachRail} from './east-reach-rail.js';
import {activateSandstoneEastThrough} from './sandstone-east-through.js';
import {createWestFoothillRail} from './west-foothill-rail.js';
import {createWestRidgeRail} from './west-ridge-rail.js';
import {activateNorthRidgeThroughRail} from './north-ridge-through.js';
import {activateCedarThroughRail} from './cedar-through-rail.js';
import {createCedarJunction,CEDAR_JUNCTION_ZONE} from './cedar-junction.js';
import {prepareCedarArchitecturePlots,createCedarFrontages} from './cedar-architecture.js';
import {createCedarCivic} from './cedar-civic.js';
import {createHarvestTown} from './harvest-town.js';
import {createWoodlandHamlets} from './woodland-hamlets.js';
import {createCountryCorridor} from './country-corridor.js';
import {createWestHarvestCorridor} from './west-harvest-corridor.js';
import {createSylvanRiverside,SYLVAN_RIVERSIDE} from './sylvan-riverbank-town.js';
import {ORCHARD_RIDGE_VILLAGE} from './orchard-ridge-village.js';
import {attachOrchardLane,ORCHARD_LANE} from './orchard-lane.js';
import {createSylvanWestbankRoad,SYLVAN_WESTBANK} from './sylvan-westbank-road.js';
import {createWestRidgeMarket,WEST_MARKET_CENTRE} from './west-ridge-market.js';
import {createRidgeGreen,RIDGE_GREEN} from './ridge-green-village.js';
import {createSandstoneDistricts} from './sandstone-districts.js';
import {createCaravanQuarter,CARAVAN_QUARTER} from './sandstone-caravan-quarter.js';
import {createEastWorkyard,EAST_WORKYARD} from './east-reach-workyard.js';
import {createEastReachCorridor,EAST_REACH_SITE} from './east-reach-corridor.js';
import {createEastReachVillage} from './east-reach-village.js';
import {EAST_REACH_VILLAGE} from './east-reach-village-layout.js';
import {createCruiseTarget,cruiseCommand} from './drone-cruise.js';
import {textIfChanged,attrIfChanged,styleIfChanged,hideIfChanged,classIfChanged} from './hud-dom.js';
import {parkOwnedRide,parkedRideBounds,parkedRideNearby} from './parked-ride.js';
import {createColliderQuery} from './spatial-colliders.js';
import laneCacheURL from './planning/organic-lane-cache-data.json.gz?url';
import {activeTerrain} from './planning/organic-runtime.js';
import {createContinentalTerrain,createContinentalProfile,CONTINENT_BOUNDS} from './planning/continental-terrain.js';
import {DESERT_SITE} from './continent-zoning.js';
import {activateCedarThroughReview} from './cedar-through-review-activation.js';
import {southeastGeographyCandidate as capitalBayGeography,SOUTHEAST_MAINLAND as CAPITAL_BAY_COAST,SOUTHEAST_ISLANDS,SOUTHEAST_DESTINATIONS as CONTINENT_DESTINATIONS,SOUTHEAST_RIVERS as CONTINENT_RIVERS,SOUTHEAST_LAKES as CONTINENT_LAKES,SOUTHEAST_PLANNED_ROADS as CONTINENT_ROADS,SOUTHEAST_PLANNED_RAIL as CONTINENT_RAIL,SOUTHEAST_AIRPORT_SURVEYS,isProtectedSoutheastPhysical} from './southeast-geography-candidate.js';
import {withFloatingOrigin} from './world-origin.js';
import {createContinentMap,formatMapDistance} from './continent-map.js';
import {CORAL_COVE} from './coral-coast-geography.js';
import {createContinentalLife} from './continental-life.js';
import {createRegionalResidents} from './regional-residents.js';
import {createRegionalTraffic} from './regional-traffic.js';
import {createContinentalHighway} from './continental-highway.js';
import {createCountryAirfields} from './country-airfields.js';
import {CHARTER_VERIFIED_ROUTES,charterStand,charterBoardingSpot,planCharter,charterPose,charterCamera,createPassengerCharterAircraft} from './civil-charter.js';
import {CAPITAL_EXPANSION_ZONE} from './capital-expansion-layout.js';
import {createCapitalNetwork,EAST_GARDENS_ZONE} from './capital-network.js';
import {createArcadeExpressway} from './arcade-expressway.js';
import {createCapitalArchitecture} from './capital-architecture.js';
import {createCapitalRoadsidePolish} from './capital-roadside-polish.js';
import {highestRegionalSurface,chooseRegionalTravelSurface,regionalAirSpawnHint} from './regional-travel-surface.js';
import {createWinterSurface} from './winter-surface.js';
import {createRegionalFeatureStream,planRegionalFeatures} from './regional-feature-stream.js';
import {createBoostMotionBlurPass} from './boost-motion-blur.js';
import {createPlanarWaterReflection} from './planar-water-reflection.js';
import {createAmbientDust} from './ambient-dust.js';
import {createRegionalGrass} from './regional-grass.js';
import {createWaterNavigationDomain} from './water-navigation-domain.js';
import {createSwimNavigation,createRenderedBedSampler} from './swim-navigation.js';
import {createSwimVisuals} from './swim-visuals.js';
import {regionalSwimDestinations,regionalSwimBank,regionalSwimLabel,createRegionalSwimNavigation} from './regional-swim-site.js';
import {marinaBoatObstacles} from './boat-navigation.js';
import {MARINA_DECKS} from './planning/organic-geography-v3.js';
import {capitalRiverSwimArea,capitalRiverSwimTerrain,CAPITAL_NORTH_RIVER_BANK,CAPITAL_UPPER_POOL_BANK,CAPITAL_TRIBUTARY_POOL_BANK} from './capital-river-swim.js';
import * as T from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import { districtProjects, projects } from './projects.js';
import { buildScene } from './scene.js';
import {createArtworkStream,prioritizeCampusArt} from './artwork-stream.js';
import {createBillboardMotion,createInlineMotion} from './campaign-media.js';
import {roomForWalkEntrance} from './walk-entrances.js';
import {VENUE_EVENTS,venueCollection,venueState,seeVenue,saveVenueBookmark} from './venue-events.js';
import wordmark from '../identity/wordmark-reverse.svg';
import launchDrone from './entry-drone.webp';
import { DISTRICTS, CONTACT, LAUNCH, PAD, LIMITS, freshFlight, canLand, advance, clamp, distanceToPad, nearestPad, routeInput, CAMERA_MODES, nextCamera, cameraPose, sweepPose, wrapAngle, forwardVector, headingToward, smoothAngle, travelPose, FAST_TRAVEL_SECONDS } from './flight.js';
import { createFlightAudio } from './audio.js';
import {AVENUE,inAvenueFootprint} from './avenue/layout.js';
import {closestRoad} from './traffic-paths.js';
import {advanceGroundRide,makeGroundColliderIndex,safeGroundSpawn,resolveGroundRideSurface,isFourWheelRide} from './manual-traffic.js';
import {beginBodyAction,tickBodyAction,clearBodyAction} from './player-body-actions.js';
import {advanceWalk,walkSurface,resolvePedestrianFloor,prepareWalkObstacles,pedestrianClear,safeWalkSpawn,walkCameraPose,nearContext,companionInView,bazaarContexts,bazaarPropBounds,stationContexts,makeCityMap,mapPercent} from './pedestrian.js';
import {metroBoardingSpot,metroJourneyOptions,planMetroJourney,metroJourneyPose,metroDisembarkPoint} from './metro-service.js';
import {nearestRailAccess,nearbyRailTransfers,regionalDisembarkPoint,retryRegionalArrival} from './rail-travel.js';
import {scenicMetroPose,scenicRailPose,scenicRailCabinPose,scenicExteriorPose,createScenicTransitView} from './scenic-transit.js';
import {setJourneyExitRequest,requestedRegionalExit,requestedMetroExit,prioritizeTransitArt} from './train-ride-experience.js';
import './scenic-transit.css';
import {RESIDENTS} from './npc-characters.js';
import {beginResidentConversation,answerResidentConversation,validateResidentMemory,buildResidentDialogue} from './phase4-resident-dialogue.js';
import {validateWildlife,beginWildlifeJournal,wildlifeJournal} from './phase5-local-life.js';
import {buildInterior,INTERIORS} from './interiors.js';
import {careerState,nextCareerChapter,beginCareer,completeCareerChapter,careerForRoom,careerRooms,careerMenu,careerArchive} from './career-story.js';
import {createDanceRound,DANCE_MAX,FOLK_DANCE_PATTERN,HARVEST_DANCE_PATTERN} from './dance-session.js';
import {stamp,rewards,RACE_START,RINGS,raceStep,startRace,makePosters,photograph,deliveryStep,secretsNear} from './games.js';
import {createGameScene} from './game-scene.js';
import {gameScore,getGameObjective,objectivePosterViewpoints} from './game-objective.js';
import {buildGameHub} from './game-start-ui.js';
import {framedPoster} from './poster-hunt.js';
import {stars,missionFor,reviewMission,groundAllowed,createRides,RIDES} from './cinematic.js';
import {normalizeWardrobe,WARDROBE_OUTFITS,WARDROBE_PAGGS} from './personal-player.js';
import {resolveMovement,segmentHit} from './collision.js';
import {continuousDroneMove,groundRideCameraPose} from './physics-gameplay.js';
import {createImpactParticles} from './impact-particles.js';
import {LANDING_RADIUS,resolveLandingTarget,createRoofLandingProbe,clearLandingColumn,landingApproachClear} from './free-landing.js';
import {protectFlightCamera,protectCinematicEye,cameraRoadFloor} from './camera-safety.js';
import {lockFlightViewport} from './mobile-viewport.js';
import {QualityGovernor,QUALITY_SETTINGS,RenderBudget,FramePacer} from './graphics-quality.js';
import {useTouchControls,touchSprint} from './input-profile.js';
import {createSimulationClock,SIMULATION_STEP} from './simulation-clock.js';
import {createDayCycle} from './day-cycle.js';
import {villaInteractionPoints} from './villa-context.js';
import {restoreCanvasTarget,removeFailedPass} from './render-safety.js';
import {vehicleCapabilities,resolveVehicleIntent,createVehicleControls} from './vehicle-controls.js';
import {planRideRecovery} from './ride-recovery.js';
import {garageCatalog,createGaragePreview} from './garage-preview.js';
import {cameraFov,cameraSmoothing} from './camera-profiles.js';
import {aerialDepthNear,DEFAULT_NEAR,HIGH_AERIAL_NEAR,AERIAL_DEPTH_ENTER,AERIAL_DEPTH_EXIT} from './aerial-depth.js';
import {createInteractionResolver,nativeInputOwns} from './interaction-resolver.js';
import {createAirEventBus,AIR_EVENT} from './air-event-bus.js';
import {createPlayerStateMachine,PLAYER_ACTION as PA} from './player-state-machine.js';
import {buildPhoneShell} from './phone-ui.js';
import './phone-ui.css';
import {createSaveManager} from './save-manager.js';
import {createMissionFoundation,defaultMissionFoundation,validateMissionFoundation,FOUNDATION_RESET_PHRASE} from './mission-foundation.js';
import {createLocalLifeEconomy,localLifeExtension} from './local-life-economy.js';
import {buildLocalLifePanel} from './local-life-ui.js';
import './world.css';

const GROUND_RIDES=new Set(['car','bike','cycle','jeep','dirtbike']);
const RIDE_LABELS={swim:'Swim / dive',jeep:'Jeep-style 4×4',dirtbike:'Dirt bike'};
const HTML = `
<canvas class="flight-canvas" tabindex="0" aria-label="Drone flight area"></canvas>
<div class="flight-hud" hidden>
 <div class="creative-ticker"><span data-stars>Creative stars 0/5</span><span class="ticker-work" data-news></span><span data-art-stream></span></div>
 <div class="flight-top"><div class="flight-brand"><img src="${wordmark}" alt="Gurzant Singh"><small>AIR / Coastal city</small></div>
 <div class="flight-quick"><button data-story-status hidden aria-label="Active career story"></button><button data-menu aria-expanded="false">Menu</button><button data-exit>Exit</button></div><div class="flight-tools"><label class="flight-select">Time <select data-time aria-label="Time of day"><option value="sunset">Sunset</option><option value="day">Day</option><option value="night">Night</option><option value="cycle">Auto cycle (20 min)</option></select></label><label class="flight-select">Weather <select data-weather aria-label="Weather"><option value="clear">Clear</option><option value="rain">Rain</option><option value="fog">Fog</option><option value="snow">Snow</option></select></label><button data-mute aria-pressed="false">Mute</button><input data-volume aria-label="Master sound volume" type="range" min="0" max="1" step=".05" value=".3"><button data-audio-settings>Audio mix</button><button data-camera title="Press C">Follow</button><button data-continuous-cruise>Real-time drone cruise</button><button data-camera-recenter title="Press R">Recenter view</button><button data-camera-shake aria-pressed="false">Camera motion · off</button><button data-boost-blur aria-pressed="false">Speed blur · off</button><label class="flight-select">Graphics <select data-quality><option value="auto">Auto</option><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select><small class="flight-quality-readout" data-fps>Measuring performance…</small><small class="flight-quality-readout" data-physics-readout>Physics loading…</small></label><button data-map aria-pressed="true">Map</button><button data-places>Explore places</button><button data-photo>Photo</button><button data-talk>Talk</button><button data-metro>Metro</button><button data-charter-menu>Air charter</button><button data-games>Games</button><button data-story>Story</button><button data-rewards>Rewards</button><button data-phone>Phone</button><button data-ride>Ride</button><button data-garage>Garage</button><button data-vehicle-recover>Recover vehicle</button><button data-walk>Walk</button><button data-wardrobe>Wardrobe</button><button data-avenue>Palm Avenue</button><label class="flight-select">Radio <select data-radio aria-label="City radio"><option value="off">Off</option><option value="pulse">Studio Pulse</option><option value="coast">Coastal Chill</option><option value="desi">Own Rhythm</option></select></label><a class="flight-licence-link" href="/licenses/" target="_blank" rel="noopener noreferrer">Asset licences</a><button data-reset>Reset flight</button><button data-reset-progress>Reset saved progress</button><button data-exit>Exit</button></div></div>
 <div class="flight-readout"><div><span>Zone</span><b data-zone>Launch pad</b><small class="air-core-status" data-core-status>DRONE · 0 km/h</small></div><div><span>Height</span><b data-alt>5.0</b></div><div><span data-dest>Distance to Food</span><b data-dist>31</b></div></div>
 <section class="air-phase4-hud" data-street-race-hud hidden aria-label="Street race"><strong data-street-status>Street race</strong><small data-street-detail></small><div><button data-street-restart>Restart</button><button data-street-cancel>End race</button></div></section>
 <section class="air-phase4-hud" data-arcade-hud hidden aria-label="Fictional arcade"><strong data-arcade-status>Fictional arcade</strong><small data-arcade-detail></small><button data-arcade-cancel>End arcade</button></section>
 <button class="flight-motion-nearby" data-motion-outdoor hidden>Play nearby motion</button>
 <button class="flight-context" data-interact hidden><small>E / TAP</small><span data-context-label></span></button>
 <button class="flight-land" data-land hidden aria-label="Land (Space)" title="Land (Space)">Land<small data-landing-name aria-hidden="true"></small></button>
 <div class="flight-bottom">
  <div class="flight-map" aria-label="Country map"><div class="flight-map-head"><span>Country map</span><b data-visited>0/5</b></div><div class="flight-map-plot" tabindex="-1" aria-label="Interactive map: drag to pan, scroll or pinch to zoom"><span class="flight-marker" aria-label="Your position and heading"></span></div><div class="flight-map-controls" aria-label="Map zoom"><button data-map-cmd="out" aria-label="Zoom out">−</button><input data-map-range type="range" min="0" max="1000" step="1" value="0" aria-label="Map zoom"><button data-map-cmd="in" aria-label="Zoom in">+</button><button data-map-cmd="fit" aria-label="Fit whole country">Country</button><button data-map-cmd="locate" aria-label="Locate player">Locate</button></div><div data-map-legend aria-label="Map legend"><span class="map-legend-key"><i class="map-key-road"></i>Street / road</span><span class="map-legend-key"><i class="map-key-highway"></i>Highway</span><span class="map-legend-key"><i class="map-key-rail"></i>Rail</span><span class="map-legend-key"><i class="map-key-metro"></i>Metro</span><span class="map-legend-key"><i class="map-key-runway"></i>Runway</span><span class="map-legend-key"><i class="map-key-planned"></i>Planned site</span><span class="map-legend-key"><i class="map-key-guide"></i>You / guide</span><label class="map-future-control"><input type="checkbox" data-map-future>Future corridors</label><span class="map-legend-key map-future-key"><i class="map-key-future-road"></i>Future road</span><span class="map-legend-key map-future-key"><i class="map-key-future-rail"></i>Future rail</span><span class="map-legend-key map-future-key"><i class="map-key-airport"></i>Airport survey</span><small>Dashed future routes are not playable. Drag / pinch or use arrows and + / −. Zoom in for stations.</small></div><select data-district aria-label="Select district"></select><button data-route>Fly to district</button></div>
  <div class="flight-joystick" role="group" aria-label="Drone movement joystick" aria-describedby="flight-touch-hint" hidden><div class="flight-stick" aria-hidden="true"></div><span class="flight-joystick-label" aria-hidden="true">Fly</span><span class="flight-touch-hint" id="flight-touch-hint">Drag to fly · swipe right side to turn</span></div><div class="flight-body-actions" role="group" aria-label="On foot actions" hidden><button data-player-action="sit" aria-pressed="false" title="Z · Sit / stand">Sit</button><button data-player-action="crouch" aria-pressed="false" title="X · Crouch in place / stand">Crouch</button><button data-player-action="jump" title="Space / J · Jump">Jump</button><button data-sprint aria-pressed="false" aria-label="Hold to sprint or push joystick to edge">Run</button></div><div class="flight-vehicle-actions" role="group" aria-label="Vehicle controls" hidden><button data-vehicle-action="left" aria-label="Left indicator" aria-pressed="false" title="Left indicator ([)">←</button><button data-vehicle-action="right" aria-label="Right indicator" aria-pressed="false" title="Right indicator (])">→</button><button data-vehicle-action="horn" aria-label="Horn or bell" title="Horn / bell (B)">Horn</button><button data-vehicle-action="hazard" aria-label="Hazard lights" aria-pressed="false" title="Hazards (V)">Hazard</button><button data-ride-boost aria-pressed="false" aria-label="Hold for road boost" title="Hold for boost">Boost</button></div><div class="flight-height" role="group" aria-label="Drone altitude" hidden><button data-up aria-label="Increase height">Rise</button><button data-down aria-label="Decrease height">Lower</button></div>
  <div class="flight-controls"><b>Explore the creative city</b><div>Choose a district on the map to set a route.</div><div><kbd>W / S</kbd> or up/down · forward/back</div><div><kbd>A / D</kbd> or left/right · rotate 360°</div><div><kbd>Q / E</kbd> or wheel · height</div><div><kbd>Shift</kbd> · boost · <kbd>C</kbd> · camera</div><div>Hold left mouse and drag · look around</div><div>Phone: left joystick moves, right swipe turns</div><div><kbd>Space</kbd> · land / take off · <kbd>Esc</kbd> · exit</div></div>
 </div>
</div>
<div class="flight-loading" role="status" aria-live="polite"><div class="loader-pad"><span class="launch-pad-ring"></span><img src="${launchDrone}" alt=""></div><h2>Preparing for takeoff.</h2><p data-loading>Initializing launch pad and city artwork</p><progress max="18" value="1" aria-label="Flight loading progress"></progress><button class="flight-cancel" data-skip-launch>Skip city sweep</button><button class="flight-cancel" data-exit>Return to portfolio</button></div><div class="sweep-label" hidden><span>GURZANT / AIR · CITY SWEEP</span><button data-skip-sweep>Skip intro</button></div><div class="photo-notice" role="status"></div><div class="zone-cinematic" hidden><span>GURZANT / AIR</span><h2 data-zone-title></h2><p data-zone-event></p><button data-skip-zone>Skip</button></div><div class="fast-travel" hidden><b data-travel-label></b><button data-travel-skip>Skip</button></div><div class="game-hud" hidden><div class="air-objective-arrow" data-objective-arrow aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20V4M5 11l7-7 7 7"/></svg></div><div class="air-objective-copy"><b data-game-status></b><small data-objective-detail></small><small data-objective-score></small></div><button data-game-cancel>End</button></div>
<output class="air-debug" data-air-debug hidden aria-label="Developer performance readout"></output><div class="robot-guide" role="status" hidden><b>AIR / Guide</b><p>Welcome to the city! Pick a district on your map and fly there, or visit the Metro for a quicker ride.</p><button data-guide-close>Dismiss</button></div>
<div class="flight-dialog" data-dialog hidden role="dialog" aria-modal="true" aria-labelledby="air-dialog-title"><h2 id="air-dialog-title" data-dialog-title></h2><div data-dialog-content></div><button data-dialog-close>Close</button></div>
<section class="air-dance-hud" data-dance-hud hidden aria-label="Night Session step challenge"><div class="air-dance-head"><b>Night Session</b><button data-dance-mute aria-pressed="false">Mute</button><button data-dance-back>Back to floor</button></div><strong data-dance-cue>Get ready</strong><small data-dance-beat-label>Watch the cue</small><progress data-dance-progress value="0" max="1" aria-label="Round progress"></progress><div class="air-dance-buttons"><button data-dance-left aria-label="Left step, A or left arrow">Left <kbd>A / ←</kbd></button><button data-dance-right aria-label="Right step, D or right arrow">Right <kbd>D / →</kbd></button></div><div data-dance-score>0 / 3100</div><small data-dance-result aria-live="polite">Get ready</small><button data-dance-replay hidden>Play again</button></section><div class="room-navigation" hidden><small class="room-desktop-help">WASD to move · Drag or ← / → to look · E to talk</small><button data-room-interact hidden><small>E / TAP</small><span data-room-context-label></span></button></div><div class="interior-hud" hidden><b data-interior-title></b><button data-room-mute aria-pressed="false">Mute</button><a data-room-journal href="/blog/" target="_blank" rel="noopener noreferrer" hidden>Read studio journal</a><button data-room-spotify hidden>Open Spotify tracks</button><button data-arcade-start hidden>Fictional token arcade</button><button data-room-goldie hidden>Goldie · Play</button><button data-room-rest hidden>Game life / Rest</button><button data-story-archive hidden>Inspect story archive</button><button data-room-motion hidden>Play room motion</button><button data-room-next-motion hidden>Next motion clip</button><small data-room-motion-status aria-live="polite"></small><button data-field-notes>Field notes</button><button data-room-reset>Reset view</button><button data-room-exit>Back to district</button></div>
<aside class="flight-native-motion" data-native-motion hidden aria-label="Campaign motion player"><header><strong data-native-title></strong><button data-native-close aria-label="Close and stop campaign video">Close</button></header><div data-native-slot></div><small data-motion-status role="status" aria-live="polite"></small><button data-native-retry hidden>Retry video</button></aside>
<div class="metro-window" hidden><div class="metro-frame"><span data-train-status role="status" aria-live="polite">Station service</span><button data-train-fastwait>Fast-forward wait</button><button data-train-arrive>Cancel wait</button><button data-train-alight aria-pressed="false" hidden>Get off at next stop</button><button data-train-exit-world>Exit AIR</button></div></div>
<div class="metro-window charter-window station-wait" hidden><div class="metro-frame"><span data-charter-status role="status" aria-live="polite">Passenger charter</span><button data-charter-view>View opposite side</button><button data-charter-cancel>Cancel boarding</button><button data-charter-exit>Exit AIR</button></div></div>
<section class="flight-panel" aria-labelledby="flight-panel-title" hidden><div class="flight-panel-head"><div><h2 id="flight-panel-title">Food district.</h2><p data-panel-description></p></div><button data-takeoff>Take off <svg class="flight-link-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M6 18 18 6M7 6h11v11"/></svg></button></div><div class="flight-projects"></div></section>
<div class="flight-error" role="alert" hidden><h2>Flight unavailable.</h2><p data-error></p><button data-exit>Return to portfolio</button></div>`;

export async function startDrone({entry,onExit,runtime={}}) {
  const overlay=document.createElement('div');
  overlay.className='drone-interface';overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-label','Drone mode · Creative coastal city');overlay.innerHTML=HTML;
  document.body.append(overlay);
  const q=s=>overlay.querySelector(s), qa=s=>Array.from(overlay.querySelectorAll(s));
  // Only cache nodes from the fixed overlay shell, never a room, gallery or
  // replaceable dialog child. Avoid repeated document walks every host refresh.
  const ui={dialog:q('[data-dialog]'),panel:q('.flight-panel'),hud:q('.flight-hud'),game:q('.game-hud'),gameStatus:q('[data-game-status]')};
  const controller=new AbortController(), signal=controller.signal;
  const on=(target,event,fn,options={})=>{if(!target)throw new Error('AIR UI control missing: '+event);target.addEventListener(event,fn,{...options,signal})};
  const viewport=lockFlightViewport(overlay);
  const priorInert=[...document.body.children].filter(n=>n!==overlay).map(n=>[n,n.inert]);priorInert.forEach(([n])=>n.inert=true);
  // Existing page videos and music stay quiet under the simulator.
  document.querySelectorAll('audio, video').forEach(m=>m.pause());
  const storage=(()=>{try{return window.localStorage}catch{return {getItem:()=>null,setItem:()=>{throw new Error("Storage unavailable")}}}})();
  const posters=makePosters(districtProjects),projectIds=projects.map(p=>p.id),posterIds=posters.map(p=>p.id),catalog={stamps:[...DISTRICTS,CONTACT,LAUNCH].map(d=>d.id),posters:posterIds,projects:projectIds,npcs:RESIDENTS.map(n=>n.id),missions:projectIds};
  const saveManager=createSaveManager(storage,{catalog,extensions:{foundation:v=>v===undefined?defaultMissionFoundation():validateMissionFoundation(v,{projectIds,posterIds}),cameramotion:v=>v===undefined?false:typeof v==='boolean'?v:null,boostblur:v=>v===undefined?false:typeof v==='boolean'?v:null,lifeeconomy:localLifeExtension,wildlife:validateWildlife,residentmemory:validateResidentMemory}});
  const progress=saveManager.progress,missionManager=createMissionFoundation({state:progress.foundation||defaultMissionFoundation(),projectIds,posterIds,allowWallet:true,allowWanted:false});let progressSaved=false,gameRunId=null;
  let canRestHere=()=>false;
  const life=createLocalLifeEconomy({state:progress.lifeeconomy,missionManager,canRest:()=>canRestHere()});
  const persist=()=>{progress.foundation=missionManager.snapshot();progress.lifeeconomy=life.saveState();progressSaved=saveManager.save();runtime.onSaveStatus?.(saveManager.status);return progressSaved};
  function missionEvent(status,id){if(!bus.disposed)bus.emit(AIR_EVENT.MISSION_CHANGED,{id:String(id),status});}
  function startGameMission(kind,proof){if(phase4Mode)return false;stopWildlife();const before=missionManager.snapshot().active;if(before){const same=before.missionId===kind;const changed=same?missionManager.restart(before.runId,proof):null;if(changed?.ok){gameRunId=changed.runId;life.recordEvent('mission-failed',{id:before.missionId,runId:before.runId});life.recordEvent('mission-start',{id:kind,runId:gameRunId});missionEvent('running',kind);persist();return true}missionManager.fail(before.runId,'cancelled');life.recordEvent('mission-failed',{id:before.missionId,runId:before.runId});missionEvent('failed',before.missionId)}
    const result=missionManager.start(kind,proof);runtime.onMissionStatus?.({ok:result.ok,reason:result.reason,kind,race:proof?.race?{...proof.race}:null,mode:phase4Mode});gameRunId=result.ok?result.runId:null;if(result.ok){life.recordEvent('mission-start',{id:kind,runId:gameRunId});missionEvent('running',kind);persist()}return result.ok}
  function completeGameMission(kind,proof){if(gameRunId===null)return false;const result=missionManager.complete(gameRunId,proof);if(result.ok&&!result.duplicate){life.recordEvent('mission-complete',{id:kind,runId:gameRunId});gameRunId=null;missionEvent('completed',kind);persist();return true}return false}
  function cancelGameMission(reason='cancelled'){const active=missionManager.snapshot().active;if(active){missionManager.fail(active.runId,reason);life.recordEvent('mission-failed',{id:active.missionId,runId:active.runId});missionEvent('failed',active.missionId)}gameRunId=null;persist()}

  if(progress.wildlife)progress.wildlife.active=false;progress.wardrobe=normalizeWardrobe(progress.wardrobe);progress.deliveries=gameScore(progress).counts.delivery;persist();
  let disposed=false,renderer,model,raf=0,loading=true, phase='loading', visited=new Set(progress.stamps), muted=false, state=freshFlight(), transition=null;
  let huntActive=false,launchHubPending=runtime.skipStartHub!==true,posterLocations=[],posterMountCount=-1,lastObjectiveUpdate=-Infinity;
  const vehicleControls=createVehicleControls();let race=null,delivery=null,gameScene=null,danceRound=null,danceFrame=null,danceVenue=null,lastDanceCue=-1,danceSaved=false,rides=null,rideMode='drone',composer=null,renderPass=null,bloom=null,aoPass=null,outputPass=null,boostBlur=null,zoneIntro=null,zoneSeen=new Set(),travel=null;
  let astraShoulder=null,astraSnow=null,astraRamp=null,astraTrail=[],audio=null,marine=null,marineRequest=null,marineGuide=false,physics=null,impactParticles=null,continent=null,regionMap=null,continentLife=null,highway=null,apexExpressway=null,regionalShuttle=null,capitalExpansion=null,capitalArchitecture=null,capitalRoadside=null,winterSurface=null,regionalFeatures=null,regionalResidents=null,regionalTraffic=null,planar=null,ambientDust=null,regionalGrass=null,regionalHotel=null,sunsetPort=null,sunsetCity=null,cedarRoad=null,cedarCivic=null,cedarFrontages=null,harvestTown=null,woodlandHamlets=null,countryCorridor=null,eastReach=null,eastVillage=null,westCorridor=null,westMarket=null,sylvanRoad=null,sylvanTown=null,harvestTrunk=null,sandstoneDistricts=null,airfields=null,ridgeGreen=null,caravanQuarter=null,eastWorkyard=null;
  let swimNav=null,swimVisuals=null,swimReturnCamera=0,swimRegion=false,waterDomain=null;
  const waterborne=()=>rideMode==='boat'||rideMode==='swim';
  let cruiseTarget=null;
  const worldTerrain=()=>continent?.profile||activeTerrain();
  // Movement follows actual visible mesh triangles, not the ideal continuous
  // profile used for planning. Preserve analytical fallback only before tiles
  // are streamed (e.g. initial spawn); never sample render-only aerial horizon.
  const travelGroundHeight=(x,z)=>retainedTravelFloor(x,z,{city:model?.organicTerrain,continent,terrain:worldTerrain()});
  const travelTerrain=()=>{const t=worldTerrain();return t&&{heightAt:travelGroundHeight,waterAt:(x,z,r)=>t.waterAt(x,z,r),groundMaterialAt:(x,z)=>t.groundMaterialAt?.(x,z),surfaceAt:(x,z,o)=>{const q=t.surfaceAt?.(x,z,o);return q?.kind==='ground'?{...q,y:travelGroundHeight(x,z)}:q;}};};
  const regionalRoadAt=(x,z)=>highestRegionalSurface(sunsetPort?.sample(x,z),sunsetCity?.sample(x,z),capitalExpansion?.sample(x,z)||highway?.sample(x,z),capitalRoadside?.sample(x,z),apexExpressway?.sample(x,z),cedarRoad?.localSample(x,z),cedarFrontages?.sample(x,z),harvestTown?.sample(x,z),woodlandHamlets?.sample(x,z),countryCorridor?.sample(x,z),eastReach?.sample(x,z),eastVillage?.sample(x,z),eastWorkyard?.sample(x,z),westMarket?.sample(x,z),ridgeGreen?.sample(x,z),westCorridor?.sample(x,z),sylvanRoad?.sample(x,z),sylvanTown?.sample(x,z),harvestTrunk?.sample(x,z),sandstoneDistricts?.sample(x,z),caravanQuarter?.sample(x,z),airfields?.sample(x,z),regionalFeatures?.sampleSurface(x,z));
  const nearestWesternRoad=p=>[westCorridor?.nearestRoad(p),sylvanRoad?.nearestRoad(p),harvestTrunk?.nearestRoad(p)].filter(Boolean).sort((a,b)=>a.distance-b.distance)[0]||null;
  const sunsetNearestRoad=p=>{const a=sunsetPort?.nearestRoad(p),b=sunsetCity?.nearestRoad(p);return a&&b?(b.distance<a.distance?b:a):a||b;};
  const regionalNearestRoad=(p,highwayAssist=false)=>sunsetNearestRoad(p)||airfields?.nearestRoad(p)||sylvanTown?.nearestRoad(p)||westMarket?.nearestRoad(p)||ridgeGreen?.nearestRoad(p)||eastWorkyard?.nearestRoad(p)||caravanQuarter?.nearestRoad(p)||nearestWesternRoad(p)||(cedarRoad?.localRoadNear(p.x,p.z,12)?cedarRoad.nearestRoad(p):eastVillage?.localRoadNear(p.x,p.z,10)&&eastVillage.nearestRoad(p)?eastVillage.nearestRoad(p):eastReach?.roadNear(p.x,p.z,10)&&eastReach.nearestRoad(p)?eastReach.nearestRoad(p):sandstoneDistricts?.roadNear(p.x,p.z,0)&&!countryCorridor?.roadNear(p.x,p.z,0)&&sandstoneDistricts.nearestRoad(p)?sandstoneDistricts.nearestRoad(p):countryCorridor?.roadNear(p.x,p.z,10)?countryCorridor.nearestRoad(p,{highwayAssist}):woodlandHamlets?.roadNear(p.x,p.z,12)&&woodlandHamlets.nearestRoad(p)?woodlandHamlets.nearestRoad(p):harvestTown?.roadNear(p.x,p.z,12)?harvestTown.nearestRoad(p):apexExpressway?.nearestRoad(p)||capitalExpansion?.nearestRoad(p)||highway?.nearestRoad(p));
  const insideCity=(x,z)=>x>=LIMITS.minX&&x<=LIMITS.maxX&&z>=LIMITS.far&&z<=LIMITS.near;
  const worldLimits=()=>continent?{...LIMITS,minX:CONTINENT_BOUNDS.minX,maxX:CONTINENT_BOUNDS.maxX,far:CONTINENT_BOUNDS.minZ,near:CONTINENT_BOUNDS.maxZ}:LIMITS;
  const regional=(x,z)=>!!continent&&!insideCity(x,z);
  const localFloor=(x,z)=>{const t=worldTerrain();return t?Math.max(regional(x,z)?travelGroundHeight(x,z):t.heightAt(x,z),t.waterAt(x,z)?.level??-Infinity,capitalRoadside?.sample(x,z)?.y??-Infinity):0};
  function flightLimits(){const bounds=worldLimits();if(!regional(state.x,state.z)&&!cruiseTarget&&state.y<=bounds.high+.1)return bounds;const floor=localFloor(state.x,state.z);return{...bounds,low:Math.max(bounds.low,floor+2.6),high:floor+3500};}
  function flightSpeed(boost){if(!regional(state.x,state.z)&&state.y<=LIMITS.high+.1)return boost?35:13.5;const agl=Math.max(0,state.y-localFloor(state.x,state.z));return boost?Math.min(220,35+agl*.15):Math.min(65,13.5+agl*.04)}
  function changeHeight(delta){cruiseTarget=null;const l=flightLimits();state.height=clamp(state.height+delta,l.low,l.high)}
  const regionSolids=(p,r=12)=>regional(p.x,p.z)?[...(continent.nearObstacles?.(p.x,p.z,r)||[]),...(continentLife?.obstacles(p)||[]),...(regionalResidents?.obstacles(p)||[]),...(regionalTraffic?.obstacles(p,r)||[]),...(regionalShuttle?.nearObstacles(p.x,p.z,r)||[]),...(regionalFeatures?.nearObstacles(p.x,p.z,r)||[]),...(regionalHotel?.nearObstacles(p.x,p.z,r)||[]),...(sunsetPort?.nearObstacles(p.x,p.z,r)||[]),...(sunsetCity?.nearObstacles(p.x,p.z,r)||[]),...(cedarCivic?.nearObstacles(p.x,p.z,r)||[]),...(harvestTown?.nearObstacles(p.x,p.z,r)||[]),...(woodlandHamlets?.nearObstacles(p.x,p.z,r)||[]),...(eastReach?.nearObstacles(p.x,p.z,r)||[]),...(eastVillage?.nearObstacles(p.x,p.z,r)||[]),...(eastWorkyard?.nearObstacles(p.x,p.z,r)||[]),...(westMarket?.nearObstacles(p.x,p.z,r)||[]),...(ridgeGreen?.nearObstacles(p.x,p.z,r)||[]),...(sylvanRoad?.nearObstacles(p.x,p.z,r)||[]),...(sylvanTown?.nearObstacles(p.x,p.z,r)||[]),...(sandstoneDistricts?.nearObstacles(p.x,p.z,r)||[]),...(caravanQuarter?.nearObstacles(p.x,p.z,r)||[]),...(airfields?.nearObstacles(p.x,p.z,r)||[]),...(cedarRoad?.nearObstacles(p.x,p.z,r)||[]),...(cedarFrontages?.nearObstacles(p.x,p.z,r)||[]),...(capitalArchitecture?.nearObstacles(p.x,p.z,r)||[]),...(capitalRoadside?.nearObstacles(p.x,p.z,r)||[]),...(apexExpressway?.nearObstacles(p.x,p.z,r)||[]),...(highway?.nearObstacles(p.x,p.z,r)||[])]:[];
  let phase4Mode=null,streetRace=null,streetPresentation=null,arcadeRuntime=null,phase4Epoch=0,lastPhase4Hud=-Infinity,streetSnapshot=null,streetHudBuilder=null,phase4Ticket=null,wildlifeTicket=null,phase4Run=0,phase4Reported=false,wildlifeEpoch=0;
  function stopWildlife(){wildlifeEpoch++;if(wildlifeTicket)life.cancelChallenge(wildlifeTicket);wildlifeTicket=null;if(progress.wildlife?.active){progress.wildlife.active=false;persist()}}
  const simulationClock=createSimulationClock(),bus=createAirEventBus(),player=createPlayerStateMachine({bus});
  function applyPlayer(action,payload={}){const result=player.dispatch(action,payload);if(!result.ok){console.warn('AIR transition rejected',action,result.code);return false}phase=result.current.phase;rideMode=result.current.rideMode;if(phase!=='flying'||rideMode!=='drone')cruiseTarget=null;vehicleControls.syncMode(rideMode,performance.now());simulationClock?.reset();overlay.dataset.playerPhase=phase;overlay.dataset.playerMode=result.current.mode;overlay.dataset.playerRevision=String(result.current.revision);return true}
  function verifiedPlayer(action,payload={}){if(!applyPlayer(action,{verified:true,...payload}))throw Error('AIR invalid prepared transition: '+action)}

  function releasePhysics(){physics?.dispose();physics=null;impactParticles?.dispose();impactParticles=null;}
  function startPhysics(){const show=status=>{overlay.dataset.physics=status;const label=q('[data-physics-readout]');if(label)label.textContent=status==='rapier'?'Rapier 3D physics active':status==='fallback'?'Basic collision safety · enhanced physics unavailable':'Physics loading…';};show('loading');const init=runtime.createPhysics?Promise.resolve().then(()=>runtime.createPhysics()):import('./rapier-collision.js').then(m=>m.createRapierCollisionAdapter());init.then(adapter=>{if(disposed||phase==='error'){adapter?.dispose();return;}physics=adapter;show(adapter?'rapier':'fallback');}).catch(()=>{if(!disposed)show('fallback');});}
  function restorePage(){overlay.remove();priorInert.forEach(([n,b])=>n.inert=b);viewport.restore()}
  try {
  audio=(runtime.createAudio||createFlightAudio)();audio?.radio(progress.radio||'off');q('[data-radio]').value=progress.radio||'off';
  const audioDefaults={master:.3,music:1,effects:1,ambience:1};function applyAudioMix(){const m={...audioDefaults,...progress.audioMix};progress.audioMix=m;audio?.mix?.(m);audio?.volume(m.master);q('[data-volume]').value=String(m.master)}applyAudioMix();
  let artwork=null,textures=new Map(),logo=null, selected=PAD, automatic=null, landedPad=null, freeLanding=null, lastLandingProbe=0, landingPreview=null, landingDenied=null, graphicsTimer=0,artworkTimer=0,lastStream=0,watchdog=0;
  let venuePlayer=null,lastVenueRefresh=-Infinity;const panelMotionPlayers=[],motionHud=q('[data-native-motion]'),motionSlot=q('[data-native-slot]'),nearbyMotion=q('[data-motion-outdoor]');
  function motionStatus(text){q('[data-motion-status]').textContent=text;q('[data-native-retry]').hidden=!text.includes('unavailable');}
  function presentMotion(video,item){
    motionSlot.replaceChildren(video);video.controls=true;video.setAttribute('aria-label',item.name+' original campaign motion');q('[data-native-title]').textContent=item.name;
    motionHud.hidden=false;overlay.classList.add('air-video-open');clearInput();syncControlHud();q('[data-native-retry]').hidden=true;
    // Source assignment and play happen synchronously in the same visitor gesture.
    return ()=>{video.remove();if(!motionSlot.firstChild){motionHud.hidden=true;overlay.classList.remove('air-video-open');syncControlHud()}};
  }
  const outdoorMotion=createBillboardMotion({getMounts:()=>model?.cityDetails?.campaignMounts||[],status:motionStatus,present:presentMotion,onCandidate:item=>{nearbyMotion.hidden=!item;if(item){nearbyMotion.textContent='▶ '+item.name;nearbyMotion.setAttribute('aria-label','Play motion · '+item.name)}}});

  const keys=new Set();let mouse={x:0,z:0}, touch={x:0,z:0}, heightButton=0, joystickId=null,autoTouchRun=false;const heightPointers=new Map(),sprintPointers=new Set(),boostPointers=new Set();
  const boostActive=()=>keys.has('shift')||boostPointers.size>0;
  let walkingReturn=false,activeContext=null,cameraMode=0,sweepElapsed=0,swept=false,photoTimer=0,interior=null,interiorId=null,ride=null,roomAngle=0,roomPitch=0,interiorReturn=null;
  let metroClockOffset=0,regionalRailClockOffset=0,scenicMetroView=null,charterRide=null,charterAircraft=null;const charterPlans=new Map();
  let last=null,lastHud=0,lastAmbient=0,lastAmbientMode='',elapsed=0,cameraTransitionUntil=-Infinity,cameraPosition=new T.Vector3(),cameraTarget=new T.Vector3(), firstFrame=true,lookYaw=0,lookPitch=0,lookDrag=null,lookEdge=0,swipeYaw=0;
  const mobile=useTouchControls({coarse:matchMedia('(pointer: coarse)').matches,fine:matchMedia('(pointer: fine)').matches,touchPoints:navigator.maxTouchPoints||0});overlay.classList.toggle('air-touch',mobile);overlay.classList.toggle('air-keyboard',!mobile);
  const weak=runtime.forceLow===true||(navigator.hardwareConcurrency||8)<=4||(navigator.deviceMemory||8)<=4;
  const debugEnabled=new URLSearchParams(window.location.search).get('debug')==='1';q('[data-air-debug]').hidden=!debugEnabled;let lastDebug=0;
  const governor=new QualityGovernor({mobile,weak,preferSmoothMobile:true}),budget=new RenderBudget({mobile,weak,preferSmoothMobile:true}),pacer=new FramePacer();
  if(runtime.forceLow===true)governor.choose('low');let lite=governor.tier==='low';q('[data-quality]').value=governor.mode;
  function exit(options={}) {
    if(disposed)return;
    finishPhase4('exit');clearCharter();scenicMetroView?.dispose();scenicMetroView=null;if(!options.skipPersist)stopWildlife();life.resetSession();if(phase==='interior')clearInput();applyPlayer(PA.EXIT);bus.dispose();disposed=true;releasePhysics();ambientDust?.dispose();ambientDust=null;planar?.dispose();planar=null;marine?.dispose();swimVisuals?.dispose();clearVenueMedia();outdoorMotion.dispose();panelMotionPlayers.forEach(p=>p.stop());clearTimeout(watchdog);clearTimeout(helpTimer);clearTimeout(graphicsTimer);clearTimeout(artworkTimer);artwork?.dispose();stopDance(false);aoPass?.dispose();bloom?.dispose();boostBlur?.dispose();outputPass?.dispose();composer?.dispose();missionManager.resetSession('exit');if(!options.skipPersist)persist();interior?.dispose();controller.abort();clearTimeout(photoTimer);cancelAnimationFrame(raf);audio?.close();
    qa('video').forEach(v=>{v.pause();v.removeAttribute('src');v.load();});
    winterSurface?.dispose();winterSurface=null;astraSnow?.dispose();astraSnow=null;astraRamp?.dispose();astraRamp=null;astraShoulder=null;astraTrail=[];
    if(model){const geometries=new Set(),materials=new Set();model.scene.traverse(o=>{
      if(o.geometry)geometries.add(o.geometry);if(o.material)for(const m of [].concat(o.material))materials.add(m);
    });geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());}
    rides?.dispose?.();ridgeGreen?.dispose();ridgeGreen=null;airfields?.dispose();airfields=null;regionMap?.dispose();regionMap=null;regionalGrass?.dispose();regionalGrass=null;sunsetCity?.dispose();sunsetCity=null;sunsetPort?.dispose();sunsetPort=null;regionalHotel?.dispose();regionalHotel=null;cedarCivic?.dispose();cedarCivic=null;harvestTown?.dispose();harvestTown=null;woodlandHamlets?.dispose();woodlandHamlets=null;eastWorkyard?.dispose();eastWorkyard=null;eastVillage?.dispose();eastVillage=null;sylvanTown?.dispose();sylvanTown=null;harvestTrunk?.dispose();harvestTrunk=null;sylvanRoad?.dispose();sylvanRoad=null;westMarket?.dispose();westMarket=null;westCorridor?.dispose();westCorridor=null;eastReach?.dispose();eastReach=null;caravanQuarter?.dispose();caravanQuarter=null;sandstoneDistricts?.dispose();sandstoneDistricts=null;countryCorridor?.dispose();countryCorridor=null;regionalTraffic?.dispose();regionalTraffic=null;regionalResidents?.dispose();regionalResidents=null;regionalFeatures?.dispose();regionalFeatures=null;continentLife?.dispose();continentLife=null;capitalRoadside?.dispose();capitalRoadside=null;capitalArchitecture?.dispose();capitalArchitecture=null;cedarFrontages?.dispose();cedarFrontages=null;cedarRoad?.dispose();cedarRoad=null;capitalExpansion?.dispose();capitalExpansion=null;continent?.dispose();continent=null;regionalShuttle?.dispose();regionalShuttle=null;apexExpressway?.dispose();apexExpressway=null;highway?.dispose();highway=null;model?.dispose();if(!artwork)textures.forEach(t=>t.dispose());logo?.dispose();renderer?.dispose();renderer?.forceContextLoss();
    restorePage();onExit();
  }
  function error(message) {
    if(disposed)return;
    clearVenueMedia();outdoorMotion.clear();interior?.stopMotion?.();panelMotionPlayers.forEach(p=>p.stop());
    finishPhase4('error');clearCharter();scenicMetroView?.dispose();scenicMetroView=null;life.resetSession();applyPlayer(PA.ERROR);releasePhysics();ambientDust?.dispose();ambientDust=null;planar?.dispose();planar=null;clearTimeout(watchdog);clearTimeout(helpTimer);clearTimeout(graphicsTimer);clearTimeout(artworkTimer);stopDance(false);cancelAnimationFrame(raf);audio?.close();audio=null;q('.zone-cinematic').hidden=true;q('.sweep-label').hidden=true;q('.metro-window').hidden=true;q('.interior-hud').hidden=true;q('.room-navigation').hidden=true;q('[data-dialog]').hidden=true;restoreDialogBackground();clearInput();
    q('.flight-loading').hidden=true;q('.flight-hud').hidden=true;q('.flight-panel').hidden=true;syncControlHud();overlay.classList.remove('is-landed');
    q('[data-error]').textContent=message;q('.flight-error').hidden=false;q('.flight-error button').focus();
  }
  for(const button of qa('[data-exit]'))on(button,'click',exit);
  let helpTimer=0;function hideHelpLater(){clearTimeout(helpTimer);helpTimer=setTimeout(()=>q('.flight-controls').classList.add('help-hidden'),5000)}
  function openContinuousCruise(){
    if(phase!=='flying'||rideMode!=='drone'||phase4Mode){toast('Switch to free drone flight before starting real-time cruise.');return;}
    const wrap=document.createElement('div'),note=document.createElement('p'),select=document.createElement('select'),start=document.createElement('button');
    note.textContent='Fly the actual route continuously through streamed terrain; no instant arrival. Long routes climb to cruising altitude and can reach 500+ km/h. The drone stops above your destination; steer or move at any time to cancel. Terrain-survey destinations are not finished cities.';
    select.setAttribute('aria-label','Real-time cruise destination');const nearby=capitalExpansion?[{...CAPITAL_EXPANSION_ZONE,regional:true},{...EAST_GARDENS_ZONE,regional:true},{id:'north-ridge-trail',name:'North Ridge open terrain',x:100,z:-1260,regional:true}]:[];const hotel=regionalHotel?.site;const list=[LAUNCH,...available(),...nearby,...(hotel?[{...hotel,x:hotel.arrivalX,z:hotel.arrivalZ}]:[]),...(apexExpressway?.destinations||[]),...(cedarRoad?[{...CEDAR_JUNCTION_ZONE,regional:true}]:[]),...(harvestTown?.destination?[harvestTown.destination]:[]),...(harvestTown?.neighbourhoodDestination?[harvestTown.neighbourhoodDestination]:[]),...(woodlandHamlets?.destinations||[]),...(eastReach?.destination?[eastReach.destination]:[]),...(continent?regionalSwimDestinations(worldTerrain()):[]),...regionalDestinations()];
    for(const d of list){const opt=document.createElement('option');opt.value=d.id;opt.textContent=d.name+(d.regional?' · regional terrain':'');select.append(opt)}
    if(list.some(d=>d.id===selected.id))select.value=selected.id;
    start.textContent='Start continuous flight';start.dataset.startCruise='';
    wrap.append(note,select,start);on(start,'click',()=>{const dest=list.find(d=>d.id===select.value);const clearance=Math.max(60,...(model?.colliders||[]).map(b=>Number.isFinite(b.maxY)?b.maxY+5:0));const plan=createCruiseTarget(state,dest,{bounds:worldLimits(),clearance});
      if(!plan){toast('Select a destination further away in this world.');return;}
      closeDialog();setMenu(false);clearInput();automatic=null;marineGuide=false;selected=dest;syncDistrictSelect();cruiseTarget=plan;toast('Continuous cruise to '+dest.name+' · steer to cancel');canvas.focus({preventScroll:true});
    });showDialog('AIR / Real-time drone cruise',wrap);
  }
  on(q('[data-continuous-cruise]'),'click',openContinuousCruise);
  function setMenu(show){if(show&&danceRound)stopDance(false);overlay.classList.toggle('flight-menu-open',show);q('[data-menu]').setAttribute('aria-expanded',String(show));clearInput();syncControlHud()}
  hideHelpLater();on(q('[data-menu]'),'click',()=>setMenu(!overlay.classList.contains('flight-menu-open')));
  // Touch ownership follows the current vehicle AND active play state. Native
  // hidden is intentional: an irrelevant altitude button must not remain
  // focusable or accessible when driving or walking.
  let controlMode=null,controlsWereActive=false;
  function controlsActive(){return !danceRound&&phase==='flying'&&!document.hidden&&motionHud.hidden&&ui.dialog.hidden&&ui.panel.hidden&&ui.hud.hidden===false&&!overlay.classList.contains('flight-menu-open')}
  function roomControlsActive(){return phase==='interior'&&!document.hidden&&ui.dialog.hidden&&motionHud.hidden&&!overlay.classList.contains('flight-menu-open')}
  function movementActive(){return phase==='interior'?roomControlsActive()&&!danceRound:controlsActive()}
  function syncControlHud(){
    const indoor=phase==='interior',mode=indoor?'room':rideMode,active=indoor?roomControlsActive():controlsActive(),ground=mode!=='drone'&&mode!=='walk'&&mode!=='room'&&mode!=='swim';
    if(controlsWereActive!==active||controlMode!==mode){
      if(controlsWereActive&&(!active||controlMode!==mode))clearInput();
      if(!active||indoor)q('[data-interact]').hidden=true;if(!active||!indoor)q('[data-room-interact]').hidden=true;
      controlsWereActive=active;
      const stick=q('.flight-joystick'),roomNav=q('.room-navigation'),home=indoor?roomNav:q('.flight-bottom');
      if(stick.parentNode!==home){if(indoor)home.append(stick);else home.insertBefore(stick,q('.flight-height'))}
      roomNav.hidden=!indoor||!active;
      stick.hidden=!active||!mobile;
      q('.flight-height').hidden=!active||!mobile||!['drone','swim'].includes(mode);
      q('.flight-body-actions').hidden=!active||!mobile||mode!=='walk';syncVehicleHud(active,mode);
    }
    if(controlMode===mode)return;
    controlMode=mode;overlay.dataset.rideMode=rideMode;overlay.classList.toggle('air-walking',rideMode==='walk');overlay.classList.toggle('air-interior',indoor);
    const label=mode==='room'||mode==='walk'?'Walk':mode==='drone'?'Fly':isFourWheelRide(mode)?'Drive':mode==='boat'?'Sail':mode==='swim'?'Swim':'Ride';
    q('.flight-joystick-label').textContent=label;
    q('.flight-joystick').setAttribute('aria-label',indoor?'Indoor movement joystick':ground?'Steering and throttle joystick':label+' movement joystick');
    q('.flight-touch-hint').textContent=indoor?'Drag to walk · swipe right to look':mode==='swim'?'Drag to swim · swipe right to turn · Dive / Surface':ground?'↑ Accelerate · ↓ Brake / Reverse · ← / → Steer':rideMode==='walk'?'Drag gently to walk · push to edge to run · swipe right to turn':'Drag to fly · swipe right side to turn';
    q('[data-walk]').textContent=rideMode==='swim'?'Leave water':rideMode==='boat'?'Dock / disembark':rideMode==='walk'?'Return to drone':'Walk';
    q('[data-up]').textContent=mode==='swim'?'Surface':'Rise';q('[data-down]').textContent=mode==='swim'?'Dive':'Lower';
    q('[data-up]').setAttribute('aria-label',mode==='swim'?'Swim toward surface':'Increase height');q('[data-down]').setAttribute('aria-label',mode==='swim'?'Dive below water':'Decrease height');
    q('[data-camera]').disabled=mode==='swim';
    const help=q('.flight-controls');
    help.innerHTML=rideMode==='swim'?'<b>Water exploration · first-person</b><div><kbd>W / S</kbd> · swim forward / back</div><div><kbd>A / D</kbd> · turn</div><div><kbd>Q</kbd> · dive · <kbd>E</kbd> · surface</div><div><kbd>F</kbd> · leave water near a safe shore</div><div>Phone: joystick, right swipe, Dive / Surface</div><div>Menu → Walk to leave; Reset is available.</div>':rideMode==='boat'?'<b>Motor launch</b><div><kbd>W / S</kbd> or up/down · throttle and reverse</div><div><kbd>A / D</kbd> or left/right · rudder</div><div>Phone: joystick for throttle and steering</div><div>Follow the coastal map route. Only the lower river is open; low bridges block passage.</div><div><kbd>F</kbd> or tap · disembark at Marina · <kbd>Esc</kbd> · Exit</div>':ground?'<b>'+label+' the city</b><div><kbd>W / S</kbd> or up/down · throttle / brake / reverse</div><div>Normal throttle · high speed on marked clear highways<br><kbd>Shift</kbd> or hold Boost · extra speed</div><div><kbd>A / D</kbd> or left/right · steer</div><div><kbd>B</kbd> horn · <kbd>[ / ]</kbd> indicators · <kbd>V</kbd> hazards</div><div>Phone: joystick up/down for speed, side to steer</div><div>Swipe right side to turn · hold mouse and drag to look</div><div><kbd>E / F</kbd> · stop and step out · <kbd>Esc</kbd> · exit</div>':rideMode==='walk'?'<b>Explore on foot</b><div><kbd>W / S</kbd> or up/down · move</div><div><kbd>A / D</kbd> or left/right · turn</div><div><kbd>Shift</kbd> · sprint · <kbd>E</kbd> · interact / enter parked ride</div><div><kbd>Z</kbd> · sit/stand · <kbd>X</kbd> · crouch/stand · <kbd>Space / J</kbd> · jump</div><div>Phone: push joystick to edge to run · swipe right to turn</div><div><kbd>F</kbd> · return to drone · <kbd>Esc</kbd> · exit</div>':'<b>Explore the creative city</b><div>Choose a district on the map to set a route.</div><div><kbd>W / S</kbd> or up/down · forward/back</div><div><kbd>A / D</kbd> or left/right · rotate 360°</div><div><kbd>Q / E</kbd> or wheel · height</div><div><kbd>Shift</kbd> · boost · <kbd>C</kbd> · camera</div><div>Hold left mouse and drag · look around</div><div>Phone: joystick moves · swipe right side to turn</div><div><kbd>Space</kbd> · land / take off · <kbd>Esc</kbd> · exit</div>';
    if(!mobile)for(const line of help.querySelectorAll('div')){if(line.textContent.startsWith('Phone:'))line.remove();else if(line.textContent.startsWith('Swipe right side'))line.textContent='Hold left mouse and drag · look around';}
    q('.flight-canvas').setAttribute('aria-label',indoor?'First-person room · WASD move, drag to look':mode==='swim'?'First-person swimming area':mode==='boat'?'Marine navigation area':ground?'City driving area':rideMode==='walk'?'City walking area':'Drone flight area');
  }
  on(document,'keydown',e=>{
    if(e.key.toLowerCase()==='h'&&ui.dialog.hidden&&!e.target.matches?.('input,textarea,select')){q('.flight-controls').classList.toggle('help-hidden');return;}
    if(e.key==='Tab'){
      const focusables=qa('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], video[controls], [tabindex]:not([tabindex="-1"])').filter(el=>!el.closest('[hidden],[inert]'));
      // Keep focus in the current overlay, and in the landing panel while it is open.
      const list=!q('[data-dialog]').hidden?focusables.filter(el=>el.closest('[data-dialog]')):phase==='landed'?focusables.filter(el=>el.closest('.flight-panel')||el.closest('.flight-tools')||freeLanding&&el===q('[data-land]')):focusables;
      if(list.length && (!list.includes(document.activeElement)||(e.shiftKey?document.activeElement===list[0]:document.activeElement===list.at(-1)))){
        e.preventDefault();list[e.shiftKey?list.length-1:0].focus();
      }
      return;
    }
    if(e.key==='Escape'){e.preventDefault();if(danceRound){stopDance(true);return;}if(!motionHud.hidden)closeMotion();else if(!q('[data-dialog]').hidden)closeDialog();else if(phase==='interior')exitInterior();else if(phase==='metro')cancelMetroWait();else if(phase==='air-charter')cancelCharter();else if(phase==='autofly'){if(travel?.to.id==='marina'){travel=null;automatic=null;marineGuide=false;state.height=state.y;applyPlayer(PA.CANCEL_TRAVEL);q('.fast-travel').hidden=true;q('[data-travel-skip]').hidden=false;firstFrame=true;}else finishTravel();}else if(phase==='landed')takeoff();else exit();return;}
    if(e.target?.closest?.('video'))return;
    if(phase==='loading'||phase==='error'||!q('[data-dialog]').hidden||e.target.matches('input,video,a,select'))return;
    const k=e.key.toLowerCase();
    if(danceRound){const step=({a:'left',arrowleft:'left',d:'right',arrowright:'right'})[k];if(step&&!e.ctrlKey&&!e.metaKey&&!e.altKey){e.preventDefault();if(!e.repeat)tapDance(step);return;}if(['w','s','arrowup','arrowdown','p','e','f'].includes(k)){e.preventDefault();return;}}
    const vehicleIntent=resolveVehicleIntent({mode:rideMode,active:controlsActive(),key:e.key,code:e.code,repeat:e.repeat,ctrlKey:e.ctrlKey,metaKey:e.metaKey,altKey:e.altKey,nativeBlocked:nativeInputOwns(e)});
    if(vehicleIntent.consume){e.preventDefault();if(vehicleIntent.action)performVehicleAction(vehicleIntent.action);return}
    if(rideMode==='swim'&&controlsActive()&&!nativeInputOwns(e)){
      if(k==='e'||k==='q'){e.preventDefault();keys.add(k);return}
      if(k==='f'){e.preventDefault();if(!e.repeat)leaveSwim();return}
    }
    if(k==='e'||k==='f'||k===' '){const intent=k==='e'?'key-e':k==='f'?'key-f':'key-space';const decision=activateContext({intent,repeat:e.repeat,nativeBlocked:nativeInputOwns(e,{space:k===' ',landButton:q('[data-land]')})});if(decision.consume)e.preventDefault();return;}
    if(phase==='interior'){
      if(!roomControlsActive())return;
      if(['w','a','s','d','arrowup','arrowleft','arrowdown','arrowright','shift'].includes(k)){e.preventDefault();keys.add(k);return}
      if(k==='p'&&!e.repeat){e.preventDefault();phone()}
      return;
    }
    if(rideMode==='walk'&&controlsActive()&&!e.repeat&&['z','x','j'].includes(k)){e.preventDefault();commandBody(({z:'sit',x:'crouch',j:'jump'})[k]);return}
    if(k==='p'&&!e.repeat){e.preventDefault();phone();return;}
    if(k==='m'&&!e.repeat&&phase==='flying'){e.preventDefault();q('[data-map]').click();return;}
    if(k==='c'&&!e.repeat){e.preventDefault();switchCamera();return;}
    if(k==='r'&&!e.repeat&&phase==='flying'){e.preventDefault();recenterCamera();return;}
    if(k==='shift'){keys.add(k);return;}
    if(['w','a','s','d','arrowup','arrowleft','arrowdown','arrowright','q','e'].includes(k)){
      if((phase!=='flying'&&phase!=='interior')||(phase==='flying'&&!controlsActive()))return;
      e.preventDefault();automatic=null;cruiseTarget=null;keys.add(k);mouse={x:0,z:0};
    }
  });
  on(document,'keyup',e=>keys.delete(e.key.toLowerCase()));
  const releaseCapture=(el,id)=>{if(id!==null&&id!==undefined&&el?.hasPointerCapture?.(id))try{el.releasePointerCapture(id)}catch{}};
  const clearInput=()=>{cruiseTarget=null;simulationClock.reset();const oldJoystick=joystickId,oldLook=lookDrag?.id,oldHeight=[...heightPointers],oldSprint=[...sprintPointers],oldBoost=[...boostPointers];keys.clear();mouse={x:0,z:0};touch={x:0,z:0};heightButton=0;heightPointers.clear();sprintPointers.clear();boostPointers.clear();q('[data-ride-boost]').setAttribute('aria-pressed','false');autoTouchRun=false;q('[data-sprint]').setAttribute('aria-pressed','false');joystickId=null;lookDrag=null;lookEdge=0;swipeYaw=0;lookYaw=wrapAngle(lookYaw);if(rideMode!=='drone'&&rideMode!=='walk'){state.groundSpeed=0;state.vx=state.vz=0}q('.flight-stick').style.transform='translate(-50%,-50%)';releaseCapture(q('.flight-joystick'),oldJoystick);releaseCapture(q('.flight-canvas'),oldLook);for(const [id,{button}] of oldHeight)releaseCapture(button,id);for(const id of oldSprint)releaseCapture(q('[data-sprint]'),id);for(const id of oldBoost)releaseCapture(q('[data-ride-boost]'),id)};
  const sprintButton=q('[data-sprint]');
  on(sprintButton,'pointerdown',e=>{if(!mobile||rideMode!=='walk'||!controlsActive())return;e.preventDefault();sprintPointers.add(e.pointerId);sprintButton.setPointerCapture?.(e.pointerId);sprintButton.setAttribute('aria-pressed','true');});
  for(const event of ['pointerup','pointercancel','lostpointercapture'])on(sprintButton,event,e=>{sprintPointers.delete(e.pointerId);sprintButton.setAttribute('aria-pressed',String(sprintPointers.size>0));});
  const boostButton=q('[data-ride-boost]');
  on(boostButton,'pointerdown',e=>{if(!mobile||!GROUND_RIDES.has(rideMode)||!controlsActive())return;e.preventDefault();boostPointers.add(e.pointerId);boostButton.setPointerCapture?.(e.pointerId);boostButton.setAttribute('aria-pressed','true')});
  for(const event of ['pointerup','pointercancel','lostpointercapture'])on(boostButton,event,e=>{boostPointers.delete(e.pointerId);boostButton.setAttribute('aria-pressed',String(boostPointers.size>0))});
  on(window,'blur',clearInput);
  on(window,'pagehide',exit);
  on(document,'visibilitychange',()=>{
    clearInput();last=null;simulationClock.reset();lastAmbientMode='';audio?.visible(!document.hidden);
    if(document.hidden){stopDance(false);clearVenueMedia();outdoorMotion.clear();interior?.stopMotion?.();q('[data-room-motion]').textContent='Play room motion';q('[data-room-next-motion]').hidden=true;panelMotionPlayers.forEach(p=>p.stop());qa('video').forEach(v=>v.pause());}
  });
  function syncVehicleHud(active=controlsActive(),mode=rideMode){const caps=vehicleCapabilities(mode),group=q('.flight-vehicle-actions');group.hidden=!active||!mobile||!caps.horn;q('[data-ride-boost]').hidden=!GROUND_RIDES.has(mode);const lamps=vehicleControls.lamps(performance.now());
    for(const button of qa('[data-vehicle-action]')){const action=button.dataset.vehicleAction;button.hidden=action!=='horn'&&!caps.signals;if(action==='horn'&&caps.horn){button.textContent=caps.hornLabel;button.setAttribute('aria-label',caps.hornLabel)}if(action!=='horn')button.setAttribute('aria-pressed',String(action==='hazard'?lamps.signal==='hazard':lamps.signal===action))}
  }
  function performVehicleAction(action,fromTouch=false){const result=vehicleControls.dispatch(action,{mode:rideMode,active:controlsActive(),now:performance.now()});if(!result.ok)return false;if(action==='horn')audio?.horn?.(rideMode);syncVehicleHud();return true}
  for(const b of qa('[data-vehicle-action]'))on(b,'click',()=>{const i=resolveVehicleIntent({mode:rideMode,active:controlsActive(),touchAction:b.dataset.vehicleAction});if(i.action)performVehicleAction(i.action,true)});
  function toggleMute(){
    muted=!muted;audio?.mute(muted);q('[data-mute]').textContent=muted?'Unmute':'Mute';q('[data-mute]').setAttribute('aria-pressed',String(muted));
    qa('video').forEach(v=>v.muted=true);q('[data-room-mute]').textContent=muted?'Unmute':'Mute';q('[data-room-mute]').setAttribute('aria-pressed',String(muted));q('[data-dance-mute]').textContent=muted?'Unmute':'Mute';q('[data-dance-mute]').setAttribute('aria-pressed',String(muted));
  }
  on(q('[data-mute]'),'click',toggleMute);on(q('[data-room-mute]'),'click',toggleMute);on(q('[data-dance-mute]'),'click',toggleMute);
  function playOutdoorMotion(){if(!controlsActive())return;clearInput();outdoorMotion.play();}
  function closeMotion(){outdoorMotion.stop();interior?.stopMotion?.();q('[data-room-motion]').textContent='Play room motion';q('[data-room-next-motion]').hidden=true;roomStatus('Original stills shown.');}
  on(nearbyMotion,'click',playOutdoorMotion);
  on(q('[data-native-close]'),'click',closeMotion);
  on(q('[data-native-retry]'),'click',()=>{if(phase==='interior'){interior?.stopMotion();playRoomMotion()}else playOutdoorMotion()});
  on(q('[data-volume]'),'input',e=>{const value=Number(e.target.value);progress.audioMix.master=value;audio?.volume(value);qa('video').forEach(v=>v.volume=value);});
  on(q('[data-volume]'),'change',persist);
  function audioSettings(){const wrap=document.createElement('div');wrap.className='air-audio-settings';const note=document.createElement('p');note.textContent='Tune each sound category. Master mute overrides all categories. Portfolio campaign videos stay independently muted.';wrap.append(note);
    for(const [key,title] of [['master','Master'],['music','Music / radio'],['effects','Vehicle & effects'],['ambience','City ambience']]){const label=document.createElement('label'),name=document.createElement('span'),slider=document.createElement('input'),readout=document.createElement('output');label.className='air-audio-slider';name.textContent=title;slider.type='range';slider.min='0';slider.max='1';slider.step='.05';slider.value=String(progress.audioMix[key]);slider.setAttribute('aria-label',title+' volume');slider.dataset.audioChannel=key;readout.textContent=Math.round(Number(slider.value)*100)+'%';label.append(name,slider,readout);wrap.append(label);
      on(slider,'input',()=>{const v=Number(slider.value);progress.audioMix[key]=v;readout.textContent=Math.round(v*100)+'%';if(key==='master'){audio?.volume(v);q('[data-volume]').value=String(v);qa('video').forEach(video=>video.volume=v)}else audio?.channelVolume?.(key,v)});on(slider,'change',persist);}
    const mute=document.createElement('button');mute.textContent=muted?'Unmute all':'Mute all';mute.setAttribute('aria-pressed',String(muted));on(mute,'click',()=>{toggleMute();mute.textContent=muted?'Unmute all':'Mute all';mute.setAttribute('aria-pressed',String(muted))});wrap.append(mute);showDialog('AIR / Audio mix',wrap)}
  on(q('[data-audio-settings]'),'click',audioSettings);
  on(q('[data-reset]'),'click',()=>{
    if(phase==='loading'||phase==='error')return;
    stopDance(false);clearCharter();ambientDust?.clear();finishPhase4('reset');stopWildlife();life.resetSession();if(phase==='interior'){interior?.dispose();interior=null;interiorId=null;interiorReturn=null;q('.interior-hud').hidden=true;q('.room-navigation').hidden=true}ride=null;scenicMetroView?.dispose();scenicMetroView=null;q('.metro-window').hidden=true;overlay.classList.remove('metro-tunnel');closeDialog();outdoorMotion.clear();marine?.reset();if(rideMode==='swim'){cameraMode=swimReturnCamera;q('[data-camera]').textContent=CAMERA_MODES[cameraMode]}marineGuide=false;freeLanding=null;landingPreview=null;landingDenied=null;lastLandingProbe=0;landedPad=null;swept=true;q('.sweep-label').hidden=true;q('.flight-hud').hidden=false;closePanel();clearInput();state=freshFlight();state.y=4.4;selected=PAD;renderMap();travel=null;q('.fast-travel').hidden=true;vehicleControls.reset(performance.now());verifiedPlayer(PA.RESET);q('[data-travel-skip]').hidden=false;race=null;delivery=null;huntActive=false;cancelGameMission('reset');gameScene?.reset();impactParticles?.clear();q('.game-hud').hidden=true;automatic=null;transition=null;firstFrame=true;audio?.effect('takeoff');q('.flight-canvas').focus();
  });
  function resetProgressDialog(){const w=document.createElement('div'),p=document.createElement('p'),confirm=document.createElement('button'),cancel=document.createElement('button');p.textContent='Reset saved AIR progress on this device? This clears your stars, scores, poster collection, photos and game preferences. It does not change the portfolio or real files.';confirm.textContent='Confirm reset saved progress';confirm.dataset.confirmProgressReset='';confirm.disabled=!saveManager.status.canReset;if(confirm.disabled)p.textContent+=' '+(saveManager.status.reason||'Device storage cannot safely reset.');cancel.textContent='Keep my progress';w.append(p,confirm,cancel);on(cancel,'click',closeDialog);on(confirm,'click',()=>{const resetState={...defaultMissionFoundation(),nextRun:missionManager.snapshot().nextRun};if(!saveManager.reset({confirmed:true,extensions:{foundation:resetState}})){toast(saveManager.status.reason||'Reset not saved');return}missionManager.resetProgress(FOUNDATION_RESET_PHRASE);exit({skipPersist:true})});showDialog('AIR / Reset saved progress?',w)}
  on(q('[data-reset-progress]'),'click',resetProgressDialog);
  const canvas=q('.flight-canvas');
  on(q('[data-guide-close]'),'click',()=>q('.robot-guide').hidden=true);
  function clearVenueMedia(){venuePlayer?.stop();venuePlayer=null}
  let dialogInert=null;function restoreDialogBackground(){dialogInert?.forEach(([n,v])=>n.inert=v);dialogInert=null}
  function showDialog(title,content){if(danceRound)stopDance(false);q('[data-dialog]').classList.remove('air-start-dialog');clearVenueMedia();if(!motionHud.hidden)closeMotion();setMenu(false);q('[data-dialog-title]').textContent=title;const c=q('[data-dialog-content]');c.replaceChildren();c.append(content);q('[data-dialog]').hidden=false;if(!dialogInert){dialogInert=[...overlay.children].filter(n=>n!==ui.dialog).map(n=>[n,n.inert]);dialogInert.forEach(([n])=>n.inert=true)}ui.game.hidden=true;clearInput();syncControlHud();q('[data-dialog-close]').focus({preventScroll:true})}
  function closeDialog(){q('[data-dialog]').classList.remove('air-start-dialog');clearVenueMedia();q('[data-dialog]').hidden=true;restoreDialogBackground();syncControlHud();canvas.focus({preventScroll:true})}
  on(q('[data-dialog-close]'),'click',closeDialog);
  function nearbyResident(){if(phase!=='flying'||rideMode!=='walk')return null;const named=model?.cityLife.nearest(state);if(named&&named.distance<5.5)return named;return woodlandHamlets?.nearestResident(state)||model?.localLife?.nearestResident(state)||model?.localLife?.nearestGuide(state)||eastWorkyard?.nearestResident(state)||eastVillage?.nearestResident(state)||sylvanTown?.nearestResident(state)||westMarket?.nearestResident(state)||ridgeGreen?.nearestResident(state)||regionalResidents?.nearest(state)||null}
  function talkTo(resident){if(rideMode!=='walk'||phase!=='flying')return false;const near=nearbyResident();if(!near||near.id!==resident.id){toast('Walk closer to this resident.');return false}
   if(String(near.id).startsWith('sylvan-resident:')&&typeof near.dialogue==='string'){near.obj?.userData?.character?.speak?.();const w=document.createElement('div'),p=document.createElement('p');p.textContent=near.dialogue;w.append(p);showDialog(near.name+' · Game fiction',w);return true;}
   if(String(resident.id).startsWith('east-village-walk-')){const w=document.createElement('div'),p=document.createElement('p');p.textContent=(resident.role==='Market trader'?'Game fiction: The covered stalls are at the weekly market. Take the public footpaths past the little shops and meet the neighbours.':resident.role==='Shopkeeper'?'Game fiction: Our shopfronts open onto the new paved streets. There are three road connections back to the service junction.':'Game fiction: Welcome to East Reach. You can walk from the houses to the market and the shaded roadside rest area.');w.append(p);showDialog(resident.name,w);return true;}
   if(resident.id==='wildlife-guide'){const guide=model?.localLife?.interactGuide(state,progress);if(!guide)return false;persist();openWildlifeJournal(guide.text);return true}
   resident?.obj?.userData?.character?.speak?.();const record=beginResidentConversation(resident,progress);if(!record)return false;persist();const project=projects.find(x=>x.id===record.projectId);
   const wrap=buildResidentDialogue(document,record,{project,onChoose:id=>{const result=answerResidentConversation(record,id,progress);if(result.ok)persist();return result}});showDialog(resident.name+' · '+resident.role,wrap);return true
  }
  function talk(){
   const n=nearbyResident(),pet=rideMode==='walk'?model?.cityLife.goldieContext?.(state):null;
   if(n&&n.distance<5.5&&!pet){talkTo(n);return}
   const wrap=document.createElement('div'),p=document.createElement('p');p.textContent='Walk near a named city resident and press E or Talk. You can also play with Goldie here when he is with you.';wrap.append(p);
   if(n&&n.distance<5.5){const b=document.createElement('button');b.textContent='Talk to '+n.name;on(b,'click',()=>talkTo(n));wrap.append(b)}
   if(pet){const b=document.createElement('button');b.textContent='Meet Goldie';on(b,'click',()=>{if(model?.cityLife.goldieContext?.(state))meetGoldie();else {closeDialog();toast('Walk closer to Goldie.')}});wrap.append(b)}
   showDialog('City guide',wrap)
  }
  on(q('[data-talk]'),'click',talk);
  function currentMetroSpot(){return phase==='flying'&&rideMode==='walk'?(regionalShuttle?.stationNear({...state,rideMode,walking:true})||metroBoardingSpot({...state,rideMode},{floorAt:pedestrianFloor})):null}
  function metroDialog(){
    if(waterborne()){toast('Leave the water before riding Metro.');return}
    if(phase4Mode){toast('End the optional challenge before riding Metro.');return}
    const wrap=document.createElement('div'),p=document.createElement('p'),spot=currentMetroSpot();wrap.append(p);
    if(!spot){const nearest=nearestRailAccess(state,regionalShuttle?.stations||[]);p.setAttribute('data-nearest-station-help','');
      p.textContent='Train boarding is on foot at a real station. Nearest entrance: '+nearest.station.name+' · '+Math.round(nearest.distance)+' m direct distance. '+(nearest.regional?'Follow its physical ramp all the way to the island platform.':'Walk to the signed metro stairs or ticket entrance.')+' Then press E or open Menu → Metro. No remote boarding.';
      if(rideMode!=='walk'){const b=document.createElement('button');b.textContent='Switch to walking';on(b,'click',()=>{closeDialog();setRide('walk')});wrap.append(b);}
      showDialog('AIR Metro / Stations',wrap);return;}
    const isRegional=spot.station.id.startsWith('rail-');const destinations=isRegional?(regionalShuttle.destinationsFor?.(spot)||regionalShuttle.stations.filter(d=>d.id!==spot.station.id)):metroJourneyOptions(spot);p.textContent=isRegional?'You are at '+spot.station.name+'. Board the next physical train on this service. Other services require a real walking transfer between stations.':'You are at '+spot.station.name+' · '+(spot.kind==='platform'?'accessible platform. Select a destination served by this side. For the other direction, descend to the station entrance.':'station entrance. Choose the destination service; concourse boarding takes place when its actual train doors open.');
    const select=document.createElement('select');select.setAttribute('aria-label','Metro destination station');
    for(const d of destinations){const o=document.createElement('option'),destinationKey=d.throughJourneyKey||d.id,reviewPlan=regionalShuttle?.coordinatedThroughReview&&isRegional?regionalShuttle.planJourney(spot,destinationKey,elapsed+regionalRailClockOffset):null;o.textContent=d.name+(reviewPlan?.throughKind?' · national through review · wait '+reviewPlan.waitGameDays.toFixed(2)+' game days · ride '+Math.ceil(reviewPlan.travelSeconds/60)+' min':isRegional?' · regional shuttle':' · '+(d.side===1?'clockwise':'counterclockwise'));o.value=isRegional?destinationKey:d.zone;select.append(o)}
    wrap.append(select);if(spot.throughService||spot.coordinatedThrough){const note=document.createElement('p');note.dataset.throughReviewNotice='';note.textContent='Direct national through review: 0.3 departures per game day per direction, fewer than local services. Fast-forward wait is optional at this real platform; the train journey itself is not skipped.';wrap.append(note);}const b=document.createElement('button');b.textContent='Board metro';b.disabled=!destinations.length;wrap.append(b);
    on(b,'click',()=>startRide(select.value));
    {const transfers=nearbyRailTransfers(spot,regionalShuttle);if(transfers.length){const guide=document.createElement('p');guide.setAttribute('data-transfer-station-guide','');guide.textContent='Other nearby services: '+transfers.map(t=>t.station.name+' ('+Math.round(t.distance)+' m direct between entrances)').join(' · ')+'. Follow the actual roads and signed ramps to transfer; these are separate trains.';wrap.append(guide)}}
    showDialog('AIR Metro / '+spot.station.name,wrap)
  }
  on(q('[data-metro]'),'click',metroDialog);
  function startRide(zone){
    if(phase4Mode){toast('End the current optional challenge first.');return}
    const spot=currentMetroSpot(),isRegional=spot?.station?.id?.startsWith('rail-'),plan=isRegional?regionalShuttle?.planJourney(spot,zone,elapsed+regionalRailClockOffset):planMetroJourney(spot,zone,elapsed+metroClockOffset);
    if(!plan||!player.can(PA.BOARD_METRO,{verified:true}).ok){toast('Walk to an eligible station entrance or platform.');return}
    freeLanding=null;landedPad=null;landingPreview=null;landingDenied=null;travel=null;transition=null;walkingReturn=false;closeDialog();closePanel();clearInput();clearBodyAction(state);automatic=null;
    ride={...plan,originState:{...state,walking:true,rideMode:'walk'},aboard:false};
    verifiedPlayer(PA.BOARD_METRO);ride.revision=player.snapshot().revision;q('.flight-hud').hidden=true;q('.metro-window').hidden=false;q('.metro-window').classList.add('station-wait');q('.robot-guide').hidden=true;
    q('[data-train-fastwait]').hidden=false;q('[data-train-arrive]').hidden=false;q('[data-train-arrive]').textContent='Cancel wait';q('[data-train-alight]').hidden=true;
  }
  function finishMetroAt(p,cancelled=false){
    if(!ride||!player.can(PA.FINISH_METRO,{verified:true,expectedRevision:ride.revision}).ok)return;
    const origin=ride.originState;overlay.classList.remove('metro-tunnel');state=cancelled?{...origin}:{...freshFlight(),...p,height:p.y,walking:true,rideMode:'walk',parkedRide:origin.parkedRide};
    state.metroTime=elapsed+metroClockOffset;verifiedPlayer(PA.FINISH_METRO,{expectedRevision:ride.revision});ride=null;scenicMetroView?.dispose();scenicMetroView=null;firstFrame=true;resetLook(true);
    q('.metro-window').hidden=true;q('.metro-window').classList.remove('station-wait');q('.flight-hud').hidden=false;syncControlHud();canvas.focus({preventScroll:true});
    if(!cancelled)toast('Arrived at the station · follow the marked pedestrian exit.')
  }
  function cancelMetroWait(){if(!ride)return;if(ride.aboard){toast('Stay aboard until your destination station. You can exit AIR from this view.');return;}finishMetroAt(ride.originState,true)}
  function arrive(pose,requested=false){
    if(!ride?.aboard)return false;
    const point=(requested?requestedMetroExit:metroDisembarkPoint)(ride,pose,{floorAt:pedestrianFloor,clear:p=>{
      walkBuildings.sync(model?.colliders||emptyBounds);
      const obstacles=[...walkBuildings.near(p.x,p.z,4),...walkProps.near(p.x,p.z,4),...(model?.cityLife.pedestrianObstacles?.(p)||model?.cityLife.movingObstacles?.(p)||[])];
      return pedestrianClear(p,obstacles);
    }});
    if(!point)return false;finishMetroAt(point);return true;
  }
  on(q('[data-train-fastwait]'),'click',()=>{if(ride&&!ride.aboard){if(ride.line==='regional-shuttle')regionalRailClockOffset+=Math.max(0,ride.boardAt-(elapsed+regionalRailClockOffset))+.003;else metroClockOffset+=Math.max(0,ride.boardAt-(elapsed+metroClockOffset))+.003}});
  on(q('[data-train-arrive]'),'click',cancelMetroWait);
  function syncAlightControl(){
    const button=q('[data-train-alight]'),requested=!!ride?.exitRequested;
    button.hidden=!ride?.aboard;button.setAttribute('aria-pressed',String(requested));
    button.textContent=requested?'Stay aboard':'Get off at next stop';
  }
  on(q('[data-train-alight]'),'click',()=>{if(!ride?.aboard)return;setJourneyExitRequest(ride,regionalShuttle);syncAlightControl();
    // The visible status remains while the train is moving, on a bridge
    // or a wrong-side platform. No emergency off-track teleport.
  });
  on(q('[data-train-exit-world]'),'click',()=>exit());

  // Civilian passenger charter boards only at a surveyed dry terminal apron.
  // The exact shared registry exposes only physically controller-tested
  // directions. An unsafe route is absent rather than teleporting.
  const CHARTER_ENABLED=new Set(CHARTER_VERIFIED_ROUTES.map(r=>r.from+'--'+r.to));
  function currentCharterSpot(){return phase==='flying'&&rideMode==='walk'?charterBoardingSpot({...state,rideMode,walking:true},airfields):null;}
  function charterCeiling(x,z,r=8){
    const boxes=[...walkBuildings.near(x,z,r),...(airfields?.nearObstacles(x,z,r)||[]),...(regionalShuttle?.nearObstacles(x,z,r)||[]),...(continent?.nearPlannedObstacles(x,z,r)||[]),...(capitalArchitecture?.nearObstacles(x,z,r)||[]),...(westMarket?.nearObstacles(x,z,r)||[]),...(ridgeGreen?.nearObstacles(x,z,r)||[]),...(eastVillage?.nearObstacles(x,z,r)||[]),...(eastWorkyard?.nearObstacles(x,z,r)||[]),...(sylvanTown?.nearObstacles(x,z,r)||[])];
    let top=-Infinity;for(const b of boxes)if(x>=b.minX-r&&x<=b.maxX+r&&z>=b.minZ-r&&z<=b.maxZ+r&&Number.isFinite(b.maxY))top=Math.max(top,b.maxY);return top;
  }
  function getCharterPlan(from,to){
    if(!from||!to)return null;const id=from.spec.id+'--'+to.spec.id;if(!CHARTER_ENABLED.has(id))return null;
    if(!charterPlans.has(id)){walkBuildings.sync(model?.colliders||emptyBounds);const diagnostics=[];charterPlans.set(id,planCharter(from,to,worldTerrain(),{ceilingAt:charterCeiling,diagnostics}));if(diagnostics.length){if(!airfields.root.userData.charterDiagnostics)airfields.root.userData.charterDiagnostics={};airfields.root.userData.charterDiagnostics[id]=diagnostics;}}
    return charterPlans.get(id);
  }
  function charterDialog(){
    if(waterborne()||phase4Mode||phase!=='flying'){toast('Finish the current activity first.');return;}
    const wrap=document.createElement('div'),p=document.createElement('p'),spot=currentCharterSpot();wrap.append(p);
    if(!spot){const near=(airfields?.sites||[]).map(charterStand).filter(Boolean).sort((a,b)=>distanceToPad(state,a.walker)-distanceToPad(state,b.walker))[0];
      p.textContent=near?'Passenger boarding is only on foot at an airport apron. Nearest marked boarding square: '+near.name+' · '+Math.round(distanceToPad(state,near.walker))+' m direct. Walk around the terminal to the marked yellow square on the apron, then open Air charter.':'No surveyed airport is available.';showDialog('AIR / Passenger charter',wrap);return;}
    const plans=(airfields?.sites||[]).map(t=>getCharterPlan(spot.airport,t)).filter(Boolean);
    p.textContent=plans.length?'You are at '+spot.name+' boarding stand. Travel takes place in the continuous world with real taxi, runway, scenic flight and arrival. There is no midair exit or journey skip.':'No verified charter service is available from this stand yet.';
    const select=document.createElement('select');select.setAttribute('aria-label','Charter destination airport');
    for(const plan of plans){const option=document.createElement('option');option.value=plan.to.id;option.textContent=plan.to.name+' · '+Math.ceil(plan.duration/60)+' min scenic journey';select.append(option);}wrap.append(select);
    const b=document.createElement('button');b.textContent='Board passenger charter';b.dataset.charterBoard='';b.disabled=!plans.length;wrap.append(b);on(b,'click',()=>startCharter(select.value));showDialog('AIR / '+spot.name,wrap);
  }
  function startCharter(id){
    if(phase4Mode)return;const spot=currentCharterSpot(),to=airfields?.sites.find(t=>t.spec.id===id),plan=getCharterPlan(spot?.airport,to);
    if(!plan||!player.can(PA.BOARD_CHARTER,{verified:true}).ok){toast('Walk to the marked physical boarding stand first.');return;}
    freeLanding=null;landedPad=null;landingPreview=null;landingDenied=null;travel=null;transition=null;walkingReturn=false;closeDialog();closePanel();clearInput();clearBodyAction(state);automatic=null;setMenu(false);
    charterRide={plan,origin:{...state},startAt:elapsed+4,departed:false,side:1};charterAircraft=createPassengerCharterAircraft(model.scene);
    charterAircraft.root.userData.charterService={id:plan.id,duration:plan.duration,length:plan.length,stats:plan.stats,from:plan.from.walker,to:plan.to.walker,legs:plan.legs.map(l=>({name:l.name,start:l.start,end:l.end,length:l.length}))};
    charterAircraft.update(charterPose(plan,0),0);
    verifiedPlayer(PA.BOARD_CHARTER);charterRide.revision=player.snapshot().revision;q('.flight-hud').hidden=true;q('.robot-guide').hidden=true;q('.charter-window').hidden=false;q('[data-charter-cancel]').hidden=false;syncControlHud();
  }
  function clearCharter(){charterRide=null;charterAircraft?.dispose();charterAircraft=null;const panel=q('.charter-window');if(panel)panel.hidden=true;}
  function finishCharter(cancelled=false){
    const r=charterRide;if(!r||!player.can(PA.FINISH_CHARTER,{verified:true,expectedRevision:r.revision}).ok)return false;
    let p=r.origin;if(!cancelled){
      const target=r.plan.to.walker,floor=pedestrianFloor(target.x,target.z,{priorY:target.y});
      if(!floor||Math.abs(floor.y-target.y)>.65)return false;p={...target,y:floor.y+.025,yaw:r.plan.to.airport.dx?Math.atan2(-r.plan.to.airport.dx,-r.plan.to.airport.dz):0};
      walkBuildings.sync(model?.colliders||emptyBounds);
      if(!pedestrianClear(p,[...walkBuildings.near(p.x,p.z,4),...walkProps.near(p.x,p.z,4),...regionSolids(p,4),...(model?.cityLife.pedestrianObstacles?.(p)||[])]))return false;
    }
    state={...freshFlight(),...p,height:p.y,walking:true,rideMode:'walk',parkedRide:r.origin.parkedRide};verifiedPlayer(PA.FINISH_CHARTER,{expectedRevision:r.revision});clearCharter();q('.flight-hud').hidden=false;firstFrame=true;resetLook(true);syncControlHud();canvas.focus({preventScroll:true});if(!cancelled)toast('Arrived at the actual airport apron · walk to the terminal and highway.');return true;
  }
  function cancelCharter(){if(!charterRide)return;if(charterRide.departed){toast('Stay aboard until the destination apron · Exit AIR is available.');return;}finishCharter(true);}
  on(q('[data-charter-menu]'),'click',charterDialog);
  on(q('[data-charter-cancel]'),'click',cancelCharter);
  on(q('[data-charter-exit]'),'click',()=>exit());
  on(q('[data-charter-view]'),'click',()=>{if(charterRide)charterRide.side*=-1;});



  function enterInterior(id,fromWalk=false,door=null){if(phase4Mode){toast('End the current optional challenge first.');return;}const info=INTERIORS.find(i=>i.id===id);if(!info||!player.can(PA.ENTER_INTERIOR,{verified:true,fromWalk}).ok)return;clearBodyAction(state);interiorReturn=fromWalk?{...state}:null;clearInput();outdoorMotion.clear();panelMotionPlayers.forEach(p=>p.stop());if(door?.art)artwork?.prioritize([door.art],{front:true});if(['studio','gallery','disco','house','retail-demo'].includes(id))artwork?.prioritize(projects.filter(p=>p.image).map(p=>p.id));q('.flight-panel').hidden=true;q('.flight-hud').hidden=true;q('.robot-guide').hidden=true;interiorId=id;interior=buildInterior(id,textures,logo,{interactionId:door?.interactionId||null});lastVenueRefresh=-Infinity;q('[data-room-interact]').hidden=true;interior.resize(overlay.clientWidth,overlay.clientHeight);interior.camera.fov=cameraFov('interior',2,{portrait:overlay.clientHeight>overlay.clientWidth,speed:0});interior.camera.updateProjectionMatrix();interior.enterWalk?.();roomAngle=0;roomPitch=0;verifiedPlayer(PA.ENTER_INTERIOR,{fromWalk});q('[data-interior-title]').textContent=info.name+(id==='house'?' · fictional':'');q('[data-interior-title]').title=info.description;q('[data-story-archive]').hidden=!careerForRoom(id);q('[data-room-journal]').hidden=id!=='cafe';q('[data-room-spotify]').hidden=!['cafe','disco','music'].includes(id);q('[data-arcade-start]').hidden=id!=='music';q('[data-room-goldie]').hidden=id!=='house';q('[data-room-rest]').hidden=id!=='house';q('[data-room-motion]').hidden=!interior.motionCount;q('[data-room-motion]').textContent='Play room motion';q('[data-room-next-motion]').hidden=true;q('[data-room-motion-status]').textContent=interior.motionCount?'Original stills shown · choose Play for muted motion.':'';q('.interior-hud').hidden=false;q('[data-room-exit]').textContent=fromWalk?'Exit to street':'Back to district';syncControlHud();canvas.focus({preventScroll:true})}
  function exitInterior(){if(!player.can(PA.EXIT_INTERIOR,{verified:true}).ok)return;stopDance(false);clearVenueMedia();q('[data-room-interact]').hidden=true;interior?.dispose();interior=null;interiorId=null;clearInput();q('.interior-hud').hidden=true;q('.flight-hud').hidden=false;
    if(interiorReturn){state={...interiorReturn,walking:true,vx:0,vz:0};interiorReturn=null;verifiedPlayer(PA.EXIT_INTERIOR);firstFrame=true;q('.flight-panel').hidden=true;syncControlHud();canvas.focus();return}
    verifiedPlayer(PA.EXIT_INTERIOR);q('.flight-panel').hidden=false;syncControlHud();q('[data-takeoff]').focus()}

  on(q('[data-room-exit]'),'click',exitInterior);
  function greetGoldie(home=false){progress.goldieVisits=Math.min(999,(Number(progress.goldieVisits)||0)+1);persist();if(home)interior?.greetGoldie?.();else model?.cityLife.greetGoldie?.();toast('Goldie · hello again ('+progress.goldieVisits+' greetings)');}
  on(q('[data-room-goldie]'),'click',()=>meetGoldie(true));on(q('[data-room-rest]'),'click',gameLifeDialog);
  // Existing portfolio-selected Spotify URLs. Navigation only; no downloading,
  // in-world streaming, embedding, or playback of copyrighted recordings.
  on(q('[data-room-spotify]'),'click',()=>{const w=document.createElement('div'),p=document.createElement('p');p.textContent='Gurzant’s selected soundtrack. These links open Spotify separately; the original AIR ambient beat remains the only in-city audio. Use Mute to turn it off.';w.append(p);
   for(const [name,url] of [['Daytona','https://open.spotify.com/track/1dlCoq7vdDnuAzo3DYPTY4'],['7.7 Magnitude','https://open.spotify.com/track/1xofPJhZcfJCc66P1UAh28'],['3 DRAGS','https://open.spotify.com/track/6TkzDmN6oVbfXNG3C83J9J'],['KNOWN UNKNOWNS','https://open.spotify.com/track/4sbSV4Cw4ssinIHHzwSYTW'],['Gurzant’s Spotify profile','https://open.spotify.com/user/315utj6byhqu34b76d7ct5cmpjpq']]){const a=document.createElement('a');a.textContent=name+' · Spotify';a.href=url;a.target='_blank';a.rel='noopener noreferrer';w.append(a,document.createElement('br'))}showDialog('Official soundtrack links',w)});

  const roomStatus=text=>{q('[data-room-motion-status]').textContent=text;motionStatus(text)};
  function playRoomMotion(next=false){if(!interior||phase!=='interior')return;const playing=interior.playMotion(roomStatus,next,presentMotion);q('[data-room-motion]').textContent=playing?'Stop room motion':'Play room motion';q('[data-room-next-motion]').hidden=!playing||interior.motionCount<2;if(!playing)roomStatus('Original stills shown.');}
  on(q('[data-room-motion]'),'click',()=>playRoomMotion());
  on(q('[data-room-next-motion]'),'click',()=>{if(interior?.motionPlaying)playRoomMotion(true)});


  function refreshCareerStatus(){
    const state=careerState(progress),next=nextCareerChapter(progress),status=q('[data-story-status]');
    status.hidden=!state.active||!next;status.textContent=next?'Story '+(state.completed.length+1)+'/5':'Story complete';
  }
  function routeCareer(c){
    if(phase4Mode){toast('End the current optional challenge first.');return}if(waterborne()){toast('Leave the water before flying to a story location.');return}
    if(!c||!['flying','takingoff','landed','interior','autofly'].includes(phase)){toast('Wait until takeoff to select a story destination.');return}
    closeDialog();
    if(phase==='interior')exitInterior();
    if(phase==='landed'&&landedPad?.id===c.zone){enterInterior(c.room);return}
    if(phase==='landed'){const prior=freeLanding;closePanel();applyPlayer(PA.DISMISS_PANEL);if(!prior)state.y=4.4;freeLanding=null;state.height=state.y}
    selected=available().find(d=>d.id===c.zone);if(!selected)return;
    q('[data-district]').value=selected.id;artwork?.near(state,selected);setRoute();toast('Story route · '+c.place+' / land and enter');
  }
  function storyDialog(){
    if(phase4Mode){toast('End the current optional challenge first.');return}showDialog('AIR / Career story',careerMenu(document,progress,{
      onStart:()=>{const c=beginCareer(progress);persist();refreshCareerStatus();routeCareer(c)},
      onRoute:routeCareer,
      onRestart:()=>{const c=beginCareer(progress,{restart:true});persist();refreshCareerStatus();routeCareer(c)}
    }));
  }
  function storyArchive(){
    if(phase!=='interior'||!interiorId)return;
    const panel=careerArchive(document,progress,interiorId,{onComplete:()=>{
      const r=completeCareerChapter(progress,interiorId);if(!r.ok)return;
      persist();refreshCareerStatus();closeDialog();audio?.effect('arrival');
      toast(r.next?'Chapter complete · next '+r.next.place:'AIR career route complete!');
      if(r.next)storyDialog();else showDialog('Career story complete',careerMenu(document,progress,{onStart:()=>{},onRoute:routeCareer,onRestart:()=>{const c=beginCareer(progress,{restart:true});persist();refreshCareerStatus();routeCareer(c)}}));
    }});
    if(panel)showDialog('Career archive',panel);
  }
  on(q('[data-story]'),'click',storyDialog);
  on(q('[data-story-status]'),'click',storyDialog);
  on(q('[data-story-archive]'),'click',storyArchive);
  refreshCareerStatus();

  on(q('[data-room-reset]'),'click',()=>{if(phase!=='interior'||!interior)return;stopDance(false);closeMotion();clearInput();roomAngle=roomPitch=0;interior.enterWalk?.();syncControlHud();canvas.focus({preventScroll:true})});

  function resetLook(snap=false){lookYaw=0;lookPitch=0;lookEdge=0;if(snap){firstFrame=true;cameraTransitionUntil=-Infinity;}else cameraTransitionUntil=elapsed+.5;}
  function switchCamera(){if(rideMode==='swim')return;cameraMode=nextCamera(cameraMode);q('[data-camera]').textContent=CAMERA_MODES[cameraMode];resetLook();canvas.focus({preventScroll:true})}
  function recenterCamera(){cameraMode=0;q('[data-camera]').textContent=CAMERA_MODES[0];clearInput();resetLook(true);setMenu(false);canvas.focus({preventScroll:true})}
  on(q('[data-camera-recenter]'),'click',recenterCamera);
  on(q('[data-camera]'),'click',switchCamera);
  function refreshCameraMotion(){q('[data-camera-shake]').textContent='Camera motion · '+(progress.cameramotion?'on':'off');q('[data-camera-shake]').setAttribute('aria-pressed',String(!!progress.cameramotion))}
  refreshCameraMotion();on(q('[data-camera-shake]'),'click',()=>{progress.cameramotion=!progress.cameramotion;persist();refreshCameraMotion()});
  function refreshBoostBlur(){q('[data-boost-blur]').textContent='Speed blur · '+(progress.boostblur?'on':'off');q('[data-boost-blur]').setAttribute('aria-pressed',String(!!progress.boostblur))}refreshBoostBlur();on(q('[data-boost-blur]'),'click',()=>{progress.boostblur=!progress.boostblur;persist();refreshBoostBlur();if(!progress.boostblur)boostBlur?.disable();});

  on(q('[data-map]'),'click',()=>{const el=q('.flight-map');el.hidden=!el.hidden;q('[data-map]').setAttribute('aria-pressed',String(!el.hidden))});
  function applyGraphics(tier,notify=false){
    const settings=QUALITY_SETTINGS[tier];budget.reset(tier);lite=tier==='low';impactParticles?.setTier(tier);q('[data-fps]').textContent=(governor.fps?governor.fps+' FPS · ':'')+tier;
    if(renderer){renderer.shadowMap.enabled=!lite;model?.setGraphics?.(tier);continent?.setTier(tier);capitalArchitecture?.setTier(tier);capitalRoadside?.setTier(tier);cedarFrontages?.setTier(tier);winterSurface?.setTier(tier);astraSnow?.setTier(tier);continentLife?.setTier(tier);regionalFeatures?.setTier(tier);sandstoneDistricts?.setTier(tier);caravanQuarter?.setTier(tier);regionalHotel?.setTier(tier);sunsetPort?.setTier(tier);sunsetCity?.setTier(tier);cedarCivic?.setTier(tier);harvestTown?.setTier(tier);eastVillage?.setTier(tier);eastWorkyard?.setTier(tier);sylvanTown?.setTier(tier);ridgeGreen?.setTier(tier);woodlandHamlets?.setTier(tier);regionalResidents?.setTier(tier);regionalTraffic?.setTier(tier);regionalGrass?.setTier(tier);planar?.setTier(tier);ambientDust?.setTier(tier);
      if(!settings.post){clearTimeout(graphicsTimer);graphicsTimer=0;disposePostprocessing();aoAttempted=false}
      else if(aoPass)aoPass.enabled=tier==='high';
      resize();if(settings.post&&model)queueHighGraphics(500)}
    if(notify)toast(governor.trial?'Testing Medium detail. Auto will return to Low if flight slows.':'Graphics adjusted to '+tier+' for smoother flight.');
  }
  on(q('[data-quality]'),'change',e=>{const tier=governor.choose(e.target.value);budget.reset(tier,true);applyGraphics(tier)});

  on(q('[data-skip-launch]'),'click',()=>{swept=true;q('[data-skip-launch]').textContent='City sweep skipped';q('[data-skip-launch]').disabled=true});
  function endSweep(){if(phase!=='sweeping'||!applyPlayer(PA.FINISH_SWEEP))return;swept=true;sweepElapsed=0;state.height=4.4;firstFrame=true;q('.sweep-label').hidden=true;q('.flight-hud').hidden=false;q('.robot-guide').hidden=true;hideHelpLater();queueHighGraphics(1800);canvas.focus({preventScroll:true});maybeLaunchHub()}
  on(q('[data-skip-sweep]'),'click',endSweep);
  function toast(t){q('.photo-notice').textContent=t;clearTimeout(photoTimer);photoTimer=setTimeout(()=>q('.photo-notice').textContent='',2300)}
  function capturePhoto(){
    if(!renderer||!model||phase==='loading'||phase==='error')return;
    if(phase==='interior'&&interior)renderFrame(interior.scene,interior.camera);else renderFrame(model.scene,model.camera);
    const copy=document.createElement('canvas');copy.width=canvas.width;copy.height=canvas.height;const ctx=copy.getContext('2d');ctx.drawImage(canvas,0,0);
    const wrap=document.createElement('div'),img=document.createElement('img'),select=document.createElement('select');img.className='photo-preview';img.src=copy.toDataURL('image/png');wrap.append(img);select.setAttribute('aria-label','Photo filter');
    const filters={'Original':'none','Golden': 'sepia(.2) saturate(1.22) contrast(1.03)','Monochrome':'grayscale(1) contrast(1.1)','Cool dusk':'saturate(.85) hue-rotate(12deg) contrast(1.12)'};
    for(const name of Object.keys(filters)){const o=document.createElement('option');o.textContent=name;o.value=name;select.append(o)}wrap.append(select);on(select,'change',()=>img.style.filter=filters[select.value]);
    const save=document.createElement('button');save.textContent='Download photo';wrap.append(save);const capturedId=phase==='interior'?null:framedPoster(model.scene,model.camera,posters,progress,{city:{boxes:walkObstacles(),ground:model.terrainProfile?.heightAt}});const capturedWildlife=wildlifePhotoCandidate(),capturedWildlifeEpoch=wildlifeEpoch;if(capturedWildlife){const tag=document.createElement('p');tag.textContent='Wildlife sighting in frame · download to record';wrap.append(tag)}let saved=false;const capturedRunId=gameRunId;
    on(save,'click',()=>{const out=document.createElement('canvas');out.width=copy.width;out.height=copy.height;const c=out.getContext('2d');c.filter=filters[select.value];c.drawImage(copy,0,0);out.toBlob(blob=>{if(!blob||disposed)return;const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='Gurzant-AIR-'+Date.now()+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);if(!saved){saved=true;const wild=capturedWildlife&&capturedWildlifeEpoch===wildlifeEpoch&&wildlifePhotoCandidate()?.id===capturedWildlife.id?model.localLife.recordSighting(state,capturedWildlife.id,progress):null;if(wild?.ok){life.recordEvent('photo');if(wild.complete){if(wildlifeTicket){life.completeChallenge(wildlifeTicket,{result:wild});life.cancelChallenge(wildlifeTicket);wildlifeTicket=null}progress.wildlife.active=false;}toast('Wildlife journal · '+wild.recorded+'/'+wild.total)}const hit=photograph(progress,posters,capturedId);const mini=document.createElement('canvas');mini.width=240;mini.height=Math.round(240*out.height/out.width);mini.getContext('2d').drawImage(out,0,0,mini.width,mini.height);progress.gallery.unshift(mini.toDataURL('image/jpeg',.67));progress.gallery=progress.gallery.slice(0,10);persist();toast(hit?'Poster discovered: '+hit.name+' · +25 pts':(progressSaved?'Photo downloaded; gallery saved':'Photo downloaded; gallery session only'));if(hit&&posters.every(x=>progress.posters.includes(x.id))&&huntActive&&capturedRunId===gameRunId){completeGameMission('poster',{progress});huntActive=false;toast('Poster hunt complete · '+posters.length+'/'+posters.length+' · '+gameScore(progress).points+' pts');}updateGameHud(performance.now(),true);save.textContent=hit?'Saved · '+progress.posters.length+'/'+posters.length+' posters':'Download again'}},'image/png')});
    showDialog('AIR Photo Lab',wrap);
  }
  on(q('[data-photo]'),'click',capturePhoto);
  function switchRadio(station){progress.radio=station;audio?.radio(station);q('[data-radio]').value=station;persist()}
  on(q('[data-radio]'),'change',e=>switchRadio(e.target.value));
  const missions=projects.map(p=>missionFor(p,districtProjects));
  function missionCard(m){const box=document.createElement('div');const label=document.createElement('small');label.textContent='GAME FICTION / NOT A REAL CLIENT MESSAGE';box.append(label);const p=document.createElement('p');p.textContent=m.brief;box.append(p);const role=document.createElement('p');role.textContent='Documented role: '+m.role;box.append(role);
    if(m.image){const img=document.createElement('img');img.src=m.image;img.alt=m.name+' real portfolio artwork';img.className='photo-preview';box.append(img)}const a=document.createElement('a');a.href=m.url;a.textContent='Open real case study';box.append(a);
    const b=document.createElement('button');b.textContent='Accept mission / set route';box.append(b);on(b,'click',()=>{const d=available().find(x=>x.id===m.district);if(!d){toast('This case is accessible from Work.');return}if(!routeFromPhone(d))return;progress.mission=m.id;persist();toast('Mission accepted: '+m.name)});return box}
  function messages(){const wrap=document.createElement('div');const s=document.createElement('select');for(const m of missions){const o=document.createElement('option');o.value=m.id;o.textContent=(progress.reviewed.includes(m.id)?'Reviewed · ':'')+m.name;s.append(o)}const content=document.createElement('div');wrap.append(s,content);const show=()=>{content.replaceChildren(missionCard(missions.find(x=>x.id===s.value)||missions[0]))};on(s,'change',show);show();showDialog('Phone / Brief messages',wrap)}
  function gallery(){const w=document.createElement('div');if(!progress.gallery.length){const p=document.createElement('p');p.textContent='No photos in this device gallery yet. Take and save a photo in the city.';w.append(p)}for(const url of progress.gallery){if(typeof url!=='string'||!url.startsWith('data:image/'))continue;const img=document.createElement('img');img.className='photo-preview';img.src=url;img.alt='Your saved AIR photo';w.append(img)}showDialog('Phone / Gallery',w)}
  function routeFromPhone(d){if(phase4Mode){toast('End the current optional challenge first.');return false}if(!d||waterborne()||!['flying','landed','takingoff','autofly','interior'].includes(phase)){toast('Finish the current ride before choosing a district.');return false}closeDialog();if(phase==='interior')exitInterior();if(phase==='landed'){const prior=freeLanding;closePanel();applyPlayer(PA.DISMISS_PANEL);if(!prior)state.y=4.4;freeLanding=null;state.height=state.y}selected=d;syncDistrictSelect();artwork?.near(state,d);return setRoute()===true}
  function appendPlaces(w){
    const p=document.createElement('p');p.textContent='Choose an existing destination. To see wildlife, visit the forest and descend near the trees; on foot, push the joystick to its edge to run.';w.append(p);
    const place=(label,id,fn,available=true)=>{if(!available)return;const b=document.createElement('button');b.textContent=label;b.dataset.place=id;w.append(b);on(b,'click',()=>{if(waterborne()){toast('Leave the water first.');return}if(phase4Mode){toast('End the optional challenge first.');return}closeDialog();if(phase==='interior')exitInterior();fn()});};
    place('Heritage Quarter · gardens & house','village',()=>routeFromPhone(available().find(d=>d.id==='village')));
    place('Forest Cabin · mountain wildlife','forest',guideForest,!!model?.forestCabin);
    if(model?.mountainDam)place(DAM_APPROACH.name,DAM_APPROACH.id,()=>routeFromPhone({...DAM_APPROACH,arrivalY:DAM_APPROACH.y+5}));
    const bank={id:'mountain-reservoir-bank',name:'Mountain Reservoir · north swim bank',x:-116.12242182493537,z:-509.8885452174492,regional:true};const bankFloor=model?.terrainProfile?.surfaceAt(bank.x,bank.z);if(bankFloor&&!model.terrainProfile.waterAt(bank.x,bank.z,.34))place(bank.name,bank.id,()=>routeFromPhone({...bank,arrivalY:bankFloor.y+5}));
    place('Coastal Mansion · house & garden','villa',guideVilla,!!model?.villa);
    place('West Marina · motor launch','marina',boatDialog);
    if(continent&&model?.terrainProfile)for(const bank of [CAPITAL_NORTH_RIVER_BANK,CAPITAL_UPPER_POOL_BANK,CAPITAL_TRIBUTARY_POOL_BANK])if(!worldTerrain()?.waterAt(bank.x,bank.z,.34))place(bank.name,bank.id,()=>routeFromPhone({...bank,arrivalY:localFloor(bank.x,bank.z)+5}));
    if(continent&&regionalHotel?.site){const h=regionalHotel.site,hotel={...h,x:h.arrivalX,z:h.arrivalZ};place(hotel.name+' · coastal hotel & reception',hotel.id,()=>routeFromPhone(hotel));}
    if(continent)for(const bank of regionalSwimDestinations(worldTerrain()))place(bank.name,bank.id,()=>routeFromPhone(bank));
    if(continent){for(const t of airfields?.destinations||[])place(t.name+' · physical runway & terminal (optional drone flight)',t.id,()=>routeFromPhone(t));if(sylvanTown){const t=SYLVAN_RIVERSIDE;place(t.name+' · connected local shops (optional flight)',t.id,()=>routeFromPhone({...t,regional:true,arrivalY:(regionalRoadAt(t.x,t.z)?.y??localFloor(t.x,t.z))+5}));}if(sylvanRoad)for(const t of [sylvanRoad.forkDestination,sylvanRoad.bridgeDestination,sylvanRoad.destination,...(harvestTrunk?[harvestTrunk.destination]:[])]){place(t.name+' · connected physical road (optional flight)',t.id,()=>routeFromPhone({...t,regional:true,arrivalY:(regionalRoadAt(t.x,t.z)?.y??localFloor(t.x,t.z))+5}));}if(westMarket){const t=WEST_MARKET_CENTRE;place(t.name+' · first westbound road (optional flight)',t.id,()=>routeFromPhone({...t,regional:true,arrivalY:(regionalRoadAt(t.x,t.z)?.y??localFloor(t.x,t.z))+5}));}if(eastVillage){const t=EAST_REACH_VILLAGE;place(t.name+' · local roads & market (optional flight)',t.id,()=>routeFromPhone({...t,regional:true,arrivalY:(regionalRoadAt(t.x,t.z)?.y??localFloor(t.x,t.z))+5}));}for(const t of woodlandHamlets?.destinations||[])place(t.name+' · connected woodland village',t.id,()=>routeFromPhone(t));if(cedarRoad){const t=CEDAR_JUNCTION_ZONE;place(t.name+' · connected satellite town',t.id,()=>routeFromPhone({...t,regional:true,arrivalY:(regionalRoadAt(t.x,t.z)?.y??localFloor(t.x,t.z))+5}));}if(harvestTown?.destination){const t=harvestTown.destination;place(t.name+' · local roads & market',t.id,()=>routeFromPhone({...t,regional:true,arrivalY:(regionalRoadAt(t.x,t.z)?.y??localFloor(t.x,t.z))+5}));}if(harvestTown?.neighbourhoodDestination){const t=harvestTown.neighbourhoodDestination;place(t.name+' · connected neighborhood',t.id,()=>routeFromPhone({...t,regional:true,arrivalY:(regionalRoadAt(t.x,t.z)?.y??localFloor(t.x,t.z))+5}));}for(const rail of regionalShuttle?.stations||[]){const a=rail.access;place(rail.name+' · walk to platform',rail.id,()=>routeFromPhone({id:rail.id,name:rail.name,x:a.x,z:a.z,regional:true,arrivalY:a.y+5}));}if(apexExpressway)for(const p of apexExpressway.destinations)place(p.name,p.id,()=>routeFromPhone(p));if(highway){const t=highway.stats.end;place('Northern connector · connected mountain road','north-connector',()=>routeFromPhone({id:'north-connector',name:'Northern connector',x:t.x,z:t.z,regional:true,arrivalY:t.y+5}));}if(capitalExpansion){const t=CAPITAL_EXPANSION_ZONE;place('North Quarter · connected streets & neighbourhood','north-quarter',()=>routeFromPhone({...t,regional:true,arrivalY:(regionalRoadAt(t.x,t.z)?.y??localFloor(t.x,t.z))+5}));if(capitalExpansion.plans?.length===2){const e=EAST_GARDENS_ZONE;place('East Gardens · connected streets & landscaped park',e.id,()=>routeFromPhone({...e,regional:true,arrivalY:(regionalRoadAt(e.x,e.z)?.y??localFloor(e.x,e.z))+5}));}const trail={id:'north-ridge-trail',name:'North Ridge off-road',x:100,z:-1260,regional:true};if(!worldTerrain()?.waterAt(trail.x,trail.z,3))place('North Ridge · open off-road terrain','north-ridge-trail',()=>routeFromPhone({...trail,arrivalY:localFloor(trail.x,trail.z)+5}));}const heading=document.createElement('h3');heading.textContent='Continental destinations';w.append(heading);for(const d of regionalDestinations())place(d.name+' · '+(d.id==='capital'?'existing city · ':d.id==='central-basin'?'farmhouse & fields · ':d.id==='sandstone-hamlet'?'desert homes · ':'terrain survey · ')+Math.round(distanceToPad(state,d)/1000)+' km',d.id,()=>routeFromPhone(d));}
  }
  function placesDialog(){const w=document.createElement('div');appendPlaces(w);showDialog('Explore places',w)}
  on(q('[data-places]'),'click',placesDialog);
  function phoneMap(){const w=document.createElement('div');appendPlaces(w);for(const d of available().filter(d=>d.id!=='village')){const b=document.createElement('button');b.textContent=d.name;w.append(b);on(b,'click',()=>{routeFromPhone(d)})}const mb=document.createElement('button');mb.textContent='Metro stations';w.append(mb);on(mb,'click',()=>{if(waterborne()||!['flying','landed','takingoff','interior'].includes(phase)){toast('Finish the current ride before boarding Metro.');return}closeDialog();if(phase==='interior')exitInterior();metroDialog()});showDialog('Phone / City map',w)}
  function phone(){const go=fn=>{closeDialog();fn()};const economy=life.snapshot(),shell=buildPhoneShell(document,{balance:economy.wallet.balance,ledger:economy.ledger,lifeEnabled:economy.enabled,onGameLife:()=>go(gameLifeDialog),points:gameScore(progress).points,stars:stars(progress),reviewed:progress.reviewed.length,radio:progress.radio||'off',muted,bind:(el,fn)=>on(el,'click',fn),onMap:()=>go(phoneMap),onCamera:()=>go(capturePhoto),onGallery:()=>go(gallery),onMessages:()=>go(messages),onCareer:()=>go(storyDialog),onFieldNotes:()=>go(fieldNotes),onRewards:()=>go(rewardPanel),onRadio:switchRadio,onMute:()=>{toggleMute();return muted},onAudioSettings:()=>go(audioSettings),onGarage:()=>go(garageDialog),onMechanic:()=>go(recoverVehicleDialog),onResetProgress:()=>go(resetProgressDialog),onMenu:phase==='interior'?null:()=>{closeDialog();setMenu(true)},contactHref:'/contact/'});showDialog('AIR / In-game phone',shell)}

  function gameLifeDialog(){showDialog('AIR / Optional game life',buildLocalLifePanel(document,{life,save:persist,canRest:canRestHere,close:closeDialog}))}
  on(q('[data-phone]'),'click',phone);
  // A locally saved discovery is an optional real portfolio bookmark, not a
  // fabricated client reward or gate that prevents arrival, shopping or exits.
  function refreshVenueContext(now){
    if(danceRound){q('[data-room-interact]').hidden=true;return;}if(now-lastVenueRefresh<125)return;lastVenueRefresh=now;
    const c=contextual.display().prompt,button=q('[data-room-interact]');button.hidden=!c||c.kind!=='room';if(c)button.dataset.contextKey=c.key;else delete button.dataset.contextKey;
    const label=q('[data-room-context-label]');if(c&&label.textContent!==c.label)label.textContent=c.label;
  }
  function interactVenue(c){if(!roomControlsActive()||!c)return;if(c.id==='disco-step-session')return startDance();interior.greetVenue?.();if(seeVenue(progress,c.id)){persist();showVenueEvent(c.id)}}
  bindContextButton(q('[data-room-interact]'));
  on(q('[data-field-notes]'),'click',fieldNotes);
  function showVenueEvent(id){
    const event=VENUE_EVENTS.find(e=>e.id===id);if(!event||!venueState(progress).seen.includes(id))return;
    seeVenue(progress,id,{resume:true});persist();
    const wrap=document.createElement('div');wrap.className='venue-discovery';
    const caption=document.createElement('small'),intro=document.createElement('p');
    caption.textContent='GAME FICTION · '+event.role+' · Public portfolio work only';intro.textContent=event.intro;wrap.append(caption,intro);
    const motion=[];
    for(const key of event.projects){const item=projects.find(p=>p.id===key&&p.image);if(!item)continue;
      const article=document.createElement('article'),name=document.createElement('h3'),role=document.createElement('p'),img=document.createElement('img'),link=document.createElement('a');
      name.textContent=item.name;role.textContent='Documented portfolio role: '+item.role;img.src=item.image;img.alt=item.name+' · original portfolio artwork';img.loading='lazy';img.className='photo-preview';
      link.href=item.url;link.target='_blank';link.rel='noopener noreferrer';link.textContent='Open original case study';
      article.append(name,role,img,link);wrap.append(article);if(item.video)motion.push({item,article})
    }
    const save=document.createElement('button'),status=document.createElement('p');status.setAttribute('role','status');
    function saved(){const yes=venueState(progress).saved.includes(id);save.textContent=yes?'✓ Saved to Field notes':'Save this discovery';save.disabled=yes;status.textContent=yes?(progressSaved?'Discovery saved on this device. Revisit it from Field notes.':'Discovery retained for this session only. Storage unavailable.'):'Optional reward: one saved portfolio discovery card.'}
    saved();save.addEventListener('click',()=>{if(saveVenueBookmark(progress,id)){persist();saved()}});wrap.append(save,status);
    const back=document.createElement('button');back.textContent='Field notes';back.addEventListener('click',fieldNotes);wrap.append(back);
    showDialog(event.name,wrap);
    // One real existing clip per encounter, only loaded after a deliberate
    // native Play tap. Switching/closing the dialog releases its source.
    if(motion.length){const {item,article}=motion[0];venuePlayer=createInlineMotion(item,{volume:Number(q('[data-volume]').value)||.3,beforePlay:clearInput});article.append(venuePlayer.details)}
  }
  function fieldNotes(){
    const collection=venueCollection(progress),wrap=document.createElement('div');wrap.className='venue-discovery';
    const p=document.createElement('p');p.textContent=collection.saved.length+' saved discoveries · '+collection.seen.length+' visited exhibits. All rooms remain open; no reward is required to continue.';wrap.append(p);
    if(!collection.seen.length){const n=document.createElement('p');n.textContent='Walk into the Creative Studio or a registered preview venue and talk to its guide. Save the actual creative work you want to revisit.';wrap.append(n)}
    if(collection.last){const resume=document.createElement('button');resume.textContent='Resume last discovery';resume.addEventListener('click',()=>showVenueEvent(collection.last));wrap.append(resume)}
    for(const e of collection.entries){const b=document.createElement('button');b.textContent=(e.saved?'✓ Saved · ':'Visited · ')+e.name;b.addEventListener('click',()=>showVenueEvent(e.id));wrap.append(b)}
    showDialog('AIR / Field notes',wrap)
  }
  const groundIndex=makeGroundColliderIndex(),rideNotices=new Map();let lastRideNotice=-Infinity;
  function groundRideSurface(x,z,expectedY,mode=rideMode){const shaft=model?.villa?.garage;if(shaft?.opening(x,z))return shaft.surface(x,z,{priorY:expectedY});const road=regionalRoadAt(x,z),t=travelTerrain();if(road&&regional(x,z)){const water=t?.waterAt(x,z),y=!water?t?.heightAt(x,z):null,ground=Number.isFinite(y)?{y,kind:'ground',material:t.groundMaterialAt(x,z)}:null;return chooseRegionalTravelSurface(road,ground,expectedY,{water});}if(road){const water=t?.waterAt(x,z),y=!water?t?.heightAt(x,z):null,ground=Number.isFinite(y)?{y,kind:'ground',material:t.groundMaterialAt(x,z)}:null,matched=chooseRegionalTravelSurface(road,ground,expectedY,{water});if(matched)return matched;}return resolveGroundRideSurface(x,z,expectedY,{surface:model?.cityLife?.roadSurface,terrain:t,bounds:worldLimits(),authored:model?.walkSurface,mode});}
  const cameraVisualQuery=createColliderQuery(),cameraDetailsQuery=createColliderQuery(),buildings=createColliderQuery(),walkBuildings=createColliderQuery({projectBatch:prepareWalkObstacles}),walkProps=createColliderQuery(),emptyBounds=[];
  walkProps.sync(bazaarPropBounds);
  function staticQuery(){buildings.sync(model?.colliders||emptyBounds);return buildings}
  function visualCameraBoxes(p,wanted,previous,pad=4.6){cameraVisualQuery.sync(model?.cameraSolids||emptyBounds);cameraDetailsQuery.sync(model?.cityDetails?.cameraSolids||emptyBounds);return [...cameraVisualQuery.camera(p,wanted,previous,pad),...cameraDetailsQuery.camera(p,wanted,previous,pad)]}
  const rideHullCache=new WeakMap();
  function surveyedRideHull(b){if(!physics)return b;if(rideHullCache.has(b))return rideHullCache.get(b);const q=prepareWalkObstacles([b])[0],out=q?.corners?.length>=3&&!q.kind?{...q,kind:'building'}:q;rideHullCache.set(b,out);return out;}
  function nearbyRideBoxes(s){groundIndex.sync(model?.colliders||[]);return [...[...groundIndex.nearby(s,15)].map(surveyedRideHull),...(model?.cityLife?.walkerObstacles?.(s)||[]),...regionSolids(s,18)];}
  function rideRule(code){if(elapsed-lastRideNotice<2.8||elapsed-(rideNotices.get(code)??-Infinity)<6)return;lastRideNotice=elapsed;rideNotices.set(code,elapsed);
    const messages={'speed-limit':'Road speed limit applies here.', 'keep-left':'Keep left and follow traffic direction.', 'slow-kerb':'Slow to walking pace before mounting the kerb.', 'sidewalk':'Footpath: crawl speed. Give pedestrians priority.', 'surface':'Water, a cliff or a drop blocks this route.', 'step':'This kerb or step is too high.','speedway-end':'Arcade speed restricted to the surveyed paved straight.',yield:'Traffic signal: yield before the junction.'};
    if(messages[code])toast((model?.cityLife?.policeNear?.(state)?'Fictional AIR traffic patrol: ':'Road courtesy: ')+messages[code]);
  }
  function rideSignalAllows(p,prev){return model?.organicTraffic?.manualSignalAllows?.(p,prev)??true}
  function pedestrianFloor(x,z,opts={}){const civic=cedarCivic?.floorAt(x,z,opts);if(civic)return civic;const hotel=regionalHotel?.floorAt(x,z,opts);if(hotel)return hotel;const cargoDeck=sunsetPort?.floorAt(x,z,opts);if(cargoDeck)return cargoDeck;const rail=regionalShuttle?.walkSurface(x,z,opts);if(rail)return rail;const shaft=model?.villa?.garage;if(shaft?.opening(x,z))return shaft.surface(x,z,opts);const road=regionalRoadAt(x,z),t=travelTerrain(),expected=Number.isFinite(opts.priorY)?opts.priorY-.025:null;if(regional(x,z)){const b=worldLimits(),water=t.waterAt(x,z,.34);if(x<b.minX+.34||x>b.maxX-.34||z<b.far+.34||z>b.near-.34)return null;const y=!water?t.heightAt(x,z):null,ground=Number.isFinite(y)?{y,kind:'ground'}:null,special=!road&&!water?t.surfaceAt(x,z,opts):null;return chooseRegionalTravelSurface(road||special&&special.kind!=='ground'?road||special:null,ground,expected,{water,spawnFromY:opts.spawnFromY,tolerance:.50});}if(road){const water=t?.waterAt(x,z,.34),y=!water?t?.heightAt(x,z):null,ground=Number.isFinite(y)?{y,kind:'ground'}:null,matched=chooseRegionalTravelSurface(road,ground,expected,{water,spawnFromY:opts.spawnFromY,tolerance:.50});if(matched)return matched;}const dock=marine?.walkSurface(x,z,opts)??model?.villa?.walkSurface(x,z,opts)??model?.forestCabin?.walkSurface(x,z,opts);if(dock)return dock;return resolvePedestrianFloor(x,z,opts,{terrain:t,roadSurface:model?.cityLife?.roadSurface,authoredSurface:model?.walkSurface,fallback:walkSurface})}
  function walkObstacles(radius){
    // Index the actual oriented-footprint projections, not their authored visual
    // bounds, which can be wider or narrower. Moving actors remain live.
    walkBuildings.sync(model?.colliders||emptyBounds);
    return [...walkBuildings.near(state.x,state.z,radius),...walkProps.near(state.x,state.z,radius),...regionSolids(state,Math.max(radius,3)),...(model?.cityLife.pedestrianObstacles?.(state)||model?.cityLife.movingObstacles?.(state)||[]),...(state.parkedRide?[parkedRideBounds(state.parkedRide)]:[])];
  }
  function commandBody(kind){
    if(rideMode!=='walk'||!controlsActive())return false;
    if(!beginBodyAction(state,kind,elapsed,walkObstacles(2),pedestrianFloor)){toast(kind==='jump'?'Jump requires clear ground and headroom.':'Choose a level, clear spot for this action.');return false}
    if(kind!=='jump')clearInput();if(cameraMode===2&&kind!=='jump'){cameraMode=0;firstFrame=true;q('[data-camera]').textContent=CAMERA_MODES[cameraMode]}syncBodyButtons();canvas.focus({preventScroll:true});return true;
  }
  let bodyButtonState='';
  function syncBodyButtons(){const id=state.bodyAction?.kind||'';if(id===bodyButtonState)return;bodyButtonState=id;for(const b of qa('[data-player-action][aria-pressed]'))b.setAttribute('aria-pressed',String(id===b.dataset.playerAction))}
  function canEnterParked(){const parked=state.parkedRide;if(!parkedRideNearby(state,parked))return false;
    const from={x:state.x,y:state.y+.75,z:state.z},to={x:parked.x,y:parked.y+.60,z:parked.z};
    return ![...staticQuery().movement(from,to,.11),...regionSolids(from,5)].some(b=>{const t=segmentHit([from.x,from.y,from.z],[to.x,to.y,to.z],b,0);return t!==null&&t<.93});
  }
  function setRide(mode,enterParked=false){if(danceRound)stopDance(false);if(rideMode==='swim'){leaveSwim();return;}if(mode==='drone'&&model?.villa?.garage?.below(state)){toast('Drive or walk back up the B1 ramp before flying.');return}if(phase4Mode){toast('End the current optional challenge first.');return;}
    if(rideMode==='boat'){exitBoat();return}if(mode==='boat'){boatDialog();return}
    if(!RIDES.includes(mode)||!['flying','landed','takingoff'].includes(phase))return;
    if(phase==='landed'&&freeLanding?.kind==='roof'&&mode!=='drone'){toast('Take off and land on open ground to switch to a street ride.');return}
    const road=mode==='drone'||mode==='walk'?null:closestRoad(state);
    const leavingOwned=mode==='walk'&&GROUND_RIDES.has(rideMode);
    const park=leavingOwned?parkOwnedRide({...state,rideMode},walkObstacles(5),pedestrianFloor):null;
    if(leavingOwned&&!park){toast('Stop first, then step out where there is clear ground beside your ride.');return}
    const spawn=park?.spawn||(mode==='walk'?safeWalkSpawn(state,walkObstacles(43),pedestrianFloor):null);
    const spawnRide=p=>safeGroundSpawn(p,mode,{surfaceAt:(x,z,y)=>groundRideSurface(x,z,y,mode),staticBoxes:nearbyRideBoxes(p),traffic:model?.cityLife?.trafficNear?.(p)||[]});
    let groundSpawn=null;if(mode!=='drone'&&mode!=='walk'){const terrain=worldTerrain(),grounded=rideMode!=='drone'||phase==='landed';const visibleDeck=!grounded&&model?.cityLife?.roadSurface?.sampleLayers?.(state.x,state.z).find(p=>p.y<=state.y+.04);const hint=grounded?state.y-(rideMode==='walk'?.025:.1):regionalAirSpawnHint(regionalRoadAt(state.x,state.z),state.y,visibleDeck?.y??terrain?.heightAt(state.x,state.z));
     const parked=state.parkedRide;if(enterParked){if(!canEnterParked()||parked?.rideMode!==mode){toast('Walk beside your parked ride.');return}groundSpawn=spawnRide({...parked,y:parked.y-.1,exact:true});}else {const floor=groundRideSurface(state.x,state.z,hint,mode);if(floor)groundSpawn=spawnRide({x:state.x,z:state.z,y:floor.y,yaw:state.yaw,exact:true});}
     if(!enterParked&&!groundSpawn&&!grounded&&road&&road.distance<=65)groundSpawn=spawnRide(road);
    }
    if((mode==='walk'&&!spawn)||(mode!=='drone'&&mode!=='walk'&&!groundSpawn)){toast('No clear dry space for this ride. Move toward open ground or a street first.');return}
    clearBodyAction(state);const previousHeight=state.y,previousX=state.x,previousZ=state.z;if(phase==='landed')closePanel();freeLanding=null;landedPad=null;landingPreview=null;landingDenied=null;lastLandingProbe=0;transition=null;closeDialog();clearInput();verifiedPlayer(PA.SWITCH_RIDE,{rideMode:mode});automatic=null;state.walking=mode==='walk';walkingReturn=false;state.vx=state.vz=0;
    if(park)state.parkedRide=park.car;
    if(spawn){state.x=spawn.x;state.z=spawn.z;state.y=spawn.y}
    else if(groundSpawn){const damage=enterParked?state.parkedRide.rideDamage:null;Object.assign(state,groundSpawn);state.rideDamage=damage;delete state.parkedRide}
    else state.y=Math.max(4.4,previousHeight+2.6);
    state.height=mode==='drone'?Math.max(4.4,state.y):4.4;state.rideMode=mode;state.groundSpeed=0;firstFrame=firstFrame||Math.hypot(state.x-previousX,state.z-previousZ)>9||Math.abs(state.y-previousHeight)>8;cameraTransitionUntil=firstFrame?-Infinity:elapsed+.5;
    setMenu(false);syncControlHud();toast(mode==='drone'?'Drone flight resumed':mode==='walk'?(mobile?'On foot · drag to walk · tap to interact':'On foot · WASD to move · E to interact · F to fly'):(mobile?'Vehicle ready · ↑ accelerate · ↓ brake / reverse · ← / → steer':mode+' mode · steering active'));canvas.focus({preventScroll:true})
  }
  const contextPetScreen=new T.Vector3();
  function getVisibleGoldie(){
   let pet=(cameraMode===2||lookDrag&&Math.abs(lookYaw)>.17)?model?.cityLife.goldieContext?.(state):null;
   if(pet&&model?.camera){
    const cam=model.camera;cam.updateMatrixWorld(true);const at=[pet.x,pet.y+.4,pet.z],eye=cam.position.toArray();contextPetScreen.set(...at).project(cam);
    const boxes=staticQuery().movement(cam.position,pet,.12),clear=!boxes.some(b=>{const t=segmentHit(eye,at,b,0);return t!==null&&t<.95});
    if(!companionInView(state,pet,contextPetScreen,clear))pet=null
   }
   return pet;
  }
  function detectContext(){return contextual.display().prompt}
  function refreshContext(){const c=detectContext(),button=q('[data-interact]');activeContext=c;hideIfChanged(button,!c);if(c){attrIfChanged(button,'data-kind',c.kind);attrIfChanged(button,'data-context-key',c.key);const node=q('[data-context-label]');if(node.textContent!==c.label)node.textContent=c.label}else{if(button.hasAttribute('data-kind'))delete button.dataset.kind;if(button.hasAttribute('data-context-key'))delete button.dataset.contextKey}}
  function meetGoldie(home=false){
   const w=document.createElement('div'),p=document.createElement('p');p.textContent='Goldie · original Golden Retriever breed representation, not a scan. Choose a friendly action. Outdoors he stays close and resumes following if you walk away.';w.append(p);
   for(const [name,label] of [['hello','Say hello'],['hop','Jump'],['bow','Play bow'],['bark','Bark'],['sit','Sit'],['follow',home?'Stand':'Follow']]){
    const b=document.createElement('button');b.textContent=label;b.dataset.goldieAction=name;w.append(b);
    on(b,'click',()=>{
     if(name==='hello'){greetGoldie(home);closeDialog();return}
     const ok=home?interior?.commandGoldie?.(name):model?.cityLife.commandGoldie?.(state,name);
     closeDialog();if(ok){if(name==='bark')audio?.effect('dog-bark');toast('Goldie · '+label)}else toast('Goldie needs a clear, safe place off the road.')
    })
   }
   showDialog('Goldie',w)
  }
  function availableVillaPoints(){
    if(phase!=='flying'||rideMode!=='walk'||!model?.villa)return [];
    return villaInteractionPoints(state,model.villa.interiorInteractionPoints,(a,b,r)=>staticQuery().movement(a,b,r));
  }
  canRestHere=()=>phase==='interior'&&interiorId==='house'&&!!interior||availableVillaPoints().some(p=>p.type==='villa-seat')||phase==='flying'&&rideMode==='walk'&&cedarCivic?.interactionAt(state,3)?.id==='cedar-clinic-help'||phase==='flying'&&rideMode==='walk'&&eastReach?.nearService(state);
  function inspectVilla(value){
    const target=availableVillaPoints().find(p=>p.id===value.id);if(!target){toast('Walk closer to this mansion feature.');return false}
    const w=document.createElement('div'),detail=document.createElement('p');w.append(detail);
    if(target.assetId){const project=projects.find(p=>p.id===target.assetId);if(project){detail.textContent=project.name+' · '+project.role;
       if(project.image){const img=document.createElement('img');img.src=project.image;img.alt=project.name+' original campaign';img.style.cssText='display:block;max-width:100%;max-height:260px;object-fit:contain;margin:12px auto';w.append(img)}
       const link=document.createElement('a');link.href=project.url;link.textContent='View original case study';link.target='_blank';link.rel='noopener noreferrer';w.append(link);
    }}
    if(target.type==='villa-desk'){
      const button=document.createElement('button');button.textContent='Open wardrobe';button.dataset.villaAction='wardrobe';on(button,'click',()=>{closeDialog();wardrobeDialog()});w.append(button);
    }
    if(target.type==='villa-seat'){
      detail.textContent='A quiet lounge in the fictional coastal mansion. Rest here to restore optional game-life stamina.';
      const rest=document.createElement('button');rest.textContent='Rest beside sofa';rest.dataset.villaAction='rest';rest.disabled=!life.snapshot().enabled;on(rest,'click',()=>{const outcome=life.rest();if(outcome.ok){persist();closeDialog();toast('Stamina restored')}else toast('Enable optional game life and stand beside the sofa.')});w.append(rest);
    }
    const lights=document.createElement('button');lights.dataset.villaAction='lights';const inter=model.villa.interior;
    if(inter?.setAccentLighting){const sync=()=>{lights.textContent='Accent lights · '+(inter.accentLighting?'On':'Off');lights.setAttribute('aria-pressed',String(inter.accentLighting))};sync();on(lights,'click',()=>{if(availableVillaPoints().some(p=>p.id===target.id)){inter.setAccentLighting(!inter.accentLighting);sync()}});w.append(lights)}
    showDialog(target.name,w);return true;
  }
  function eastReachRestContext(){if(phase!=='flying'||rideMode!=='walk'||!eastReach?.nearService(state))return null;const x=EAST_REACH_SITE.x,z=EAST_REACH_SITE.z-26;return{id:'east-reach-rest',name:'East Reach rest pavilion',type:'service',x,z,y:eastReach.service.grade(x,z)+.08,description:'Actual shaded rest pavilion at the end of the connected country highway.'};}
  function inspectContext(kind,value){const c={kind,value};
   if(kind==='shop'&&['sunset-passenger-terminal','sunset-harbour-canteen'].includes(value?.id)){const hit=sunsetCity?.interactionAt(state,3);if(!hit||hit.id!==value.id){toast('Walk closer to this local public place.');return false;}const w=document.createElement('div'),p=document.createElement('p');p.textContent=hit.description;w.append(p);showDialog(hit.name,w);return true;}
   if(kind==='shop'&&value?.id==='west-market-rest'){const hit=westMarket?.interactionAt(state,3);if(!hit){toast('Walk closer to the roadside market plaza.');return false;}const w=document.createElement('div'),p=document.createElement('p');p.textContent=hit.description;w.append(p);showDialog(hit.name,w);return true;}
   if(kind==='shop'&&String(value?.id||'').match(/^(east-village-|sylvan-riverbank-town-|ridge-green-|east-reach-workyard-)/)){const hit=String(value.id).startsWith('east-reach-workyard-')?eastWorkyard?.interactionAt(state,3):String(value.id).startsWith('ridge-green-')?ridgeGreen?.interactionAt(state,3):String(value.id).startsWith('sylvan-')?sylvanTown?.interactionAt(state,3):eastVillage?.interactionAt(state,3);if(!hit||hit.id!==value.id){toast('Walk closer to the market or shop entrance.');return false;}const w=document.createElement('div'),p=document.createElement('p');p.textContent=hit.description;w.append(p);showDialog(hit.name,w);return true;}
   if(kind==='shop'&&value?.id==='east-reach-rest'){if(!eastReachRestContext()){toast('Walk closer to the shaded rest pavilion.');return false;}const w=document.createElement('div'),p=document.createElement('p');p.textContent='East Reach service junction · eight parking bays, café exterior and sheltered seating. This is an actual road connection, not the Tech Hub. Enable optional game life to restore stamina here.';w.append(p);const b=document.createElement('button');b.textContent='Rest under the pavilion · restore game stamina';b.dataset.eastReachRest='';b.disabled=!life.snapshot().enabled;on(b,'click',()=>{const r=life.rest();if(r.ok){persist();closeDialog();toast('Game stamina restored')}else toast('Stay near the pavilion and enable optional game life.')});w.append(b);showDialog('East Reach rest pavilion',w);return true;}
   if(kind==='shop'&&String(value?.id||'').startsWith('villa-'))return inspectVilla(value);
   if(kind==='shop'&&['cedar-folk-steps','harvest-green-steps'].includes(value?.id))return startDance();
   if(kind==='shop'&&String(value?.id||'').startsWith('cedar-')){const hit=cedarCivic?.interactionAt(state,3);if(!hit||hit.id!==value.id){toast('Walk closer to this public place.');return false;}const w=document.createElement('div'),p=document.createElement('p');p.textContent=hit.text||hit.description||'Fictional Cedar Junction public facility. Explore the real walkable entrance and connected streets.';w.append(p);if(hit.id==='cedar-clinic-help'){const b=document.createElement('button');b.textContent='Rest at clinic · restore game stamina';b.dataset.cedarClinicRest='';b.disabled=!life.snapshot().enabled;on(b,'click',()=>{const r=life.rest();if(r.ok){persist();closeDialog();toast('Game stamina restored')}else toast('Stay near reception and enable optional game life.')});w.append(b);}showDialog(hit.name,w);return true;}
   const w=document.createElement('div'),p=document.createElement('p');
   if(c.kind==='vehicle'){
    p.textContent='A moving vehicle in the fictional city. Inspect safely; choose your own controllable ride rather than entering moving traffic.';w.append(p);
    const b=document.createElement('button');b.textContent='Switch to my ride';w.append(b);on(b,'click',rideDialog);showDialog(c.value.name,w);return;
   }
   const zone=available().find(d=>d.id===c.value.zone);p.textContent=({gate:'Fictional residential gate on Palm Avenue. The original exterior is inspectable; this villa is not a reproduction of a real address and has no modeled interior.',park:'A fictional pocket park with a walkable path, benches and planted palms.',lamp:'A physically based street lamp with a night-light state. The source model was provided by Poly Haven under CC0.',parking:'A stationary original fleet vehicle in a marked parallel bay, separate from the through lane.', 'bus-stop':'A fictional bus shelter and scenic stop. Buses use the shared road; boarding this stop is not available yet.'}[c.value.type])||'Original scenic storefront. This exterior is inspectable; not every shop has a playable interior. Explore the district for its real case studies and available interior archives.';w.append(p);
   if(zone){const b=document.createElement('button');b.textContent='Explore '+zone.name+' facilities';w.append(b);on(b,'click',()=>{if(phase4Mode){toast('End the current optional challenge first.');return}closeDialog();landedPad=zone;selected=zone;walkingReturn=true;clearInput();openPanel()})}
   showDialog(c.value.name,w)
  }
  const contextual=createInteractionResolver(()=>({phase,rideMode,state,mobile,worldActive:controlsActive(),roomActive:roomControlsActive(),hidden:document.hidden,modalOpen:!ui.dialog.hidden||!motionHud.hidden,menuOpen:overlay.classList.contains('flight-menu-open'),freeLanding,landingPreview:()=>landingPreview,ownRide:()=>canEnterParked()?state.parkedRide:null,boatDocked:()=>marine?.dockForBoat(state),boatBoardable:()=>marine?.dockForWalker(state),roomVenue:()=>interior?.venueContext?.(),npc:nearbyResident,vehicles:()=>model?.cityLife.vehicles||[],shops:()=>[...bazaarContexts,...(model?.cityDetails?.interactionPoints||[]),...(model?.interactionPoints||[]),...availableVillaPoints(),...(harvestTown?.danceContext(state)?[harvestTown.danceContext(state)]:[]),...(cedarCivic?.danceContext(state)?[cedarCivic.danceContext(state)]:[]),...(cedarCivic?.interactionAt(state,3)?[cedarCivic.interactionAt(state,3)]:[]),...(eastReachRestContext()?[eastReachRestContext()]:[]),...(eastVillage?.interactionAt(state,3)?[eastVillage.interactionAt(state,3)]:[]),...(eastWorkyard?.interactionAt(state,3)?[eastWorkyard.interactionAt(state,3)]:[]),...(sunsetCity?.interactionAt(state,3)?[sunsetCity.interactionAt(state,3)]:[]),...(sylvanTown?.interactionAt(state,3)?[sylvanTown.interactionAt(state,3)]:[]),...(westMarket?.interactionAt(state,3)?[westMarket.interactionAt(state,3)]:[]),...(ridgeGreen?.interactionAt(state,3)?[ridgeGreen.interactionAt(state,3)]:[])],stations:()=>{const spot=currentMetroSpot();return spot?(spot.station.id.startsWith('rail-')?[{...spot.station,zone:spot.station.id,x:state.x,z:state.z,y:state.y}]:stationContexts.filter(s=>s.zone===spot.station.zone&&Math.abs(s.y-state.y)<.7)):[]},pads:available,companion:getVisibleGoldie}),{
    'input.height-up':()=>{automatic=null;keys.add('e');mouse={x:0,z:0}},'body.jump':()=>commandBody('jump'),
    'ride.enter-owned':(_,a)=>setRide(a.mode,true),'ride.exit':()=>setRide('walk'),'ride.switch':(_,a)=>setRide(a.mode),
    'boat.board':boardBoat,'boat.exit':exitBoat,'npc.talk':talkTo,'pet.meet':()=>meetGoldie(),'metro.open':metroDialog,
    'district.open':value=>{if(phase4Mode){toast('End the current optional challenge first.');return false}landedPad=value;selected=value;walkingReturn=true;clearInput();openPanel()},
    'room.enter':(value,a)=>{closeDialog();enterInterior(a.room,true,value)},'room.venue':interactVenue,
    'vehicle.inspect':value=>inspectContext('vehicle',value),'scenery.inspect':value=>inspectContext('shop',value),
    'walk.no-context':()=>toast('Walk closer to a person, storefront, vehicle, station or district beacon.'),
    'landing.try-exact':land,'landing.takeoff':takeoff
  });
  let interactionSerial=0;function activateContext(request){
    let id=null,beforeRevision=player.snapshot().revision;const decision=contextual.activate(request,{before(d){if(!['input.height-up','body.jump'].includes(d.action.type)){id='interaction-'+(++interactionSerial);bus.emit(AIR_EVENT.INTERACTION_REQUEST,{id,kind:d.action.type,source:request.intent})}},after(d,outcome){if(!id)return;const kind=d.action.type,physical=/^(ride\.|boat\.|landing\.|district\.|room\.enter)/.test(kind);const ok=kind==='walk.no-context'?false:physical?player.snapshot().revision!==beforeRevision:outcome!==false&&(!ui.dialog.hidden||(kind==='room.venue'||kind==='scenery.inspect')&&!!danceRound);bus.emit(AIR_EVENT.INTERACTION_RESULT,{id,ok})}});if(['stale-target','no-visible-context'].includes(decision.reason)){if(phase==='interior'){lastVenueRefresh=-Infinity;refreshVenueContext(performance.now())}else refreshContext()}return decision
  }
  function bindContextButton(button){let pressedKey=null;on(button,'pointerdown',()=>{pressedKey=button.dataset.contextKey||null});on(button,'pointercancel',()=>{pressedKey=null});on(button,'click',e=>{const expectedKey=pressedKey??button.dataset.contextKey??null;pressedKey=null;activateContext({intent:'context-tap',expectedKey})})}
  bindContextButton(q('[data-interact]'));
  for(const b of qa('[data-player-action]'))on(b,'click',()=>commandBody(b.dataset.playerAction));
  on(q('[data-walk]'),'click',()=>setRide(rideMode==='walk'?'drone':'walk'));
  function garageDialog(){
    const wrap=document.createElement('div'),select=document.createElement('select'),heading=document.createElement('p'),status=document.createElement('p'),swatches=document.createElement('div'),preview=document.createElement('canvas'),wardrobe=document.createElement('button');wrap.className='air-garage';swatches.className='air-garage-swatches';preview.className='air-garage-preview';preview.width=320;preview.height=192;preview.setAttribute('aria-label','Original vehicle model preview');select.setAttribute('aria-label','Garage ride');status.setAttribute('role','status');
    for(const v of garageCatalog()){const op=document.createElement('option');op.value=v.mode;op.textContent=v.name;select.append(op)}select.value=GROUND_RIDES.has(rideMode)?rideMode:'car';wardrobe.textContent='Open existing wardrobe';on(wardrobe,'click',()=>{closeDialog();wardrobeDialog()});wrap.append(select,preview,heading,swatches,status,wardrobe);
    function show(){const v=garageCatalog().find(x=>x.mode===select.value);heading.textContent=v.description+' · '+v.sourceFinish;swatches.replaceChildren();for(const s of v.swatches){const tag=document.createElement('span'),chip=document.createElement('i');chip.style.backgroundColor=s.color;tag.append(chip,document.createTextNode(s.name));swatches.append(tag)}status.textContent='Original finish preview only. No purchase, paint change or real-money transaction.';preview.hidden=true;
      if(!model||typeof renderer?.readRenderTargetPixels!=='function')return;
      rides?.prepareRide?.(v.mode,governor.tier);const asset=createGaragePreview(model.scene,v.mode);if(!asset.ok){status.textContent+=' Loaded 3D asset unavailable for preview.';return}
      let target=null;try{const scene=new T.Scene();scene.background=new T.Color('#273443');scene.add(new T.HemisphereLight('#e9edfa','#52636a',2.2),asset.root);const key=new T.DirectionalLight('#fff3df',3);key.position.set(5,8,5);scene.add(key);
        const bounds=new T.Box3().setFromObject(asset.root),center=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3()),radius=Math.max(.6,size.length()/2),cam=new T.PerspectiveCamera(38,preview.width/preview.height,.05,Math.max(50,radius*12));cam.position.copy(center).add(new T.Vector3(1,.65,1.3).normalize().multiplyScalar(radius*3.45));cam.lookAt(center);cam.updateMatrixWorld();
        target=new T.WebGLRenderTarget(preview.width,preview.height,{depthBuffer:true,stencilBuffer:false});target.texture.colorSpace=T.SRGBColorSpace;renderer.setRenderTarget(target);renderer.setScissorTest(false);renderer.render(scene,cam);const raw=new Uint8Array(preview.width*preview.height*4);renderer.readRenderTargetPixels(target,0,0,preview.width,preview.height,raw);const ctx=preview.getContext('2d'),pixels=ctx.createImageData(preview.width,preview.height);for(let row=0;row<preview.height;row++){const start=(preview.height-1-row)*preview.width*4;pixels.data.set(raw.subarray(start,start+preview.width*4),row*preview.width*4)}ctx.putImageData(pixels,0,0);preview.hidden=false;
        if(asset.modelStatus==='temporary-original-fallback'){heading.textContent=v.description+' · Temporary original fallback, source model loads when ridden.';swatches.replaceChildren();for(const s of asset.selection.swatches){const tag=document.createElement('span'),chip=document.createElement('i');chip.style.backgroundColor=s.color;tag.append(chip,document.createTextNode(s.name));swatches.append(tag)}}
      }catch(e){status.textContent+=' 3D preview could not render.';}finally{resetCanvasTarget(true);target?.dispose();asset.dispose()}
    }
    on(select,'change',show);showDialog('AIR / Garage preview',wrap);show()
  }
  on(q('[data-garage]'),'click',garageDialog);
  function recoverVehicleDialog(){
    if(phase4Mode){toast('End the challenge before vehicle recovery.');return}
    if(!GROUND_RIDES.has(rideMode)||phase!=='flying'||!model){toast('Only your stopped road ride can use local recovery.');return}
    const w=document.createElement('div'),p=document.createElement('p'),b=document.createElement('button'),result=document.createElement('p');p.textContent='AIR local recovery. The ride must be stopped. Every nearby surface and swept path is checked; no teleport through walls, water, or traffic. Existing damage, points and missions are preserved.';b.textContent='Check and recover my ride';b.dataset.recoverConfirm='';result.setAttribute('role','status');w.append(p,b,result);
    on(b,'click',()=>{if(!GROUND_RIDES.has(rideMode)||phase!=='flying')return;const plan=planRideRecovery({...state,rideMode},{surfaceAt:groundRideSurface,nearbyBoxes:nearbyRideBoxes,trafficAt:p=>model.cityLife.trafficNear?.(p)||[],physics,nearestRoad:p=>regionalRoadAt(p.x,p.z)?regionalNearestRoad(p):closestRoad({...p,levelAware:true}),reason:Math.abs(state.roll||0)>.45||Math.abs(state.pitch||0)>.4?'flip':'stuck'});
      if(!plan.ok){result.textContent=({'stop-first':'Stop first.','physics-unavailable':'Enhanced physics is unavailable; recovery has been refused.','unsafe-current-position':'No safe current support. Return to drone or use Reset flight.','righting-clearance':'Not enough clear space to right this ride.','no-safe-local-route':'No verified clear local route. Try a different position.'}[plan.reason])||'Safe recovery unavailable here.';return}
      closeDialog();clearInput();Object.assign(state,plan.pose);verifiedPlayer(PA.SWITCH_RIDE,{rideMode});firstFrame=true;resetLook(true);setMenu(false);toast(plan.distance>.05?'Ride recovered '+plan.distance.toFixed(1)+' m safely · damage retained':'Ride upright · damage retained');
    });showDialog('AIR / Vehicle recovery',w)
  }
  on(q('[data-vehicle-recover]'),'click',recoverVehicleDialog);
  function rideDialog(){if(rideMode==='swim'){swimDialog();return}if(rideMode==='boat'){boatDialog();return}const w=document.createElement('div'),p=document.createElement('p');p.textContent='Drive the sports car or off-road 4×4, ride the motorcycle, dirt bike or cycle. Use normal throttle for high speed on surveyed dry straights. Hold Shift / Boost for extra speed. Snow, grass and loose terrain change grip. Walk on sidewalks, roads and open plazas. Stop and press F to step beside your parked ride. Walk up and press E/tap Enter to drive it again. F while walking returns to the drone.';w.append(p);for(const m of RIDES){const b=document.createElement('button');b.textContent=(RIDE_LABELS[m]||m)+(m===rideMode?' · active':'');b.dataset.rideId=m;w.append(b);on(b,'click',()=>setRide(m))}const swim=document.createElement('button');swim.textContent='Swim / dive from the waterfront';swim.dataset.swimOption='';w.append(swim);on(swim,'click',swimDialog);const boat=document.createElement('button');boat.textContent='Motor launch / West Marina';boat.dataset.boatOption='';w.append(boat);on(boat,'click',boatDialog);if(model?.villa){const home=document.createElement('button');home.textContent='Fly to Coastal Mansion';home.dataset.villaGuide='';w.append(home);on(home,'click',guideVilla)}if(model?.forestCabin){const cabin=document.createElement('button');cabin.textContent='Fly to Forest Cabin';cabin.dataset.forestGuide='';w.append(cabin);on(cabin,'click',guideForest)}showDialog('Switch ride',w)}
  function physicalWaterDomain(){if(!waterDomain&&continent)waterDomain=createWaterNavigationDomain(model,continent);return waterDomain}
  function regionalWaterCeiling(x,z,level){const road=regionalRoadAt(x,z);return Number.isFinite(road?.y)&&road.y>=level-.03?road.y-.58:Infinity}
  function prepareSwim(){
    const domain=physicalWaterDomain();
    if(domain&&swimNav)return swimNav;
    if(domain){
      const t=domain.terrain,docks=marinaBoatObstacles(MARINA_DECKS,model.terrainProfile.cfg.waterLevels.sea);
      swimNav=createSwimNavigation({terrain:t,bounds:domain.bounds,minWetDepth:w=>w.owner==='regional-water'?.035:.25,
        walkFloor:(x,z,opts)=>Number.isFinite(t.heightAt(x,z))?pedestrianFloor(x,z,opts):null,
        boxes:(p,r)=>[...staticQuery().near(p.x,p.z,r+1),...regionSolids(p,r+1),...docks,...(state.parkedRide?[parkedRideBounds(state.parkedRide)]:[]),...(marine?.boatState?[{minX:marine.boatState.x-(Math.abs(Math.sin(marine.boatState.yaw))*2.1+Math.abs(Math.cos(marine.boatState.yaw))*.825),maxX:marine.boatState.x+(Math.abs(Math.sin(marine.boatState.yaw))*2.1+Math.abs(Math.cos(marine.boatState.yaw))*.825),minZ:marine.boatState.z-(Math.abs(Math.cos(marine.boatState.yaw))*2.1+Math.abs(Math.sin(marine.boatState.yaw))*.825),maxZ:marine.boatState.z+(Math.abs(Math.cos(marine.boatState.yaw))*2.1+Math.abs(Math.sin(marine.boatState.yaw))*.825),minY:marine.boatState.y-.45,maxY:marine.boatState.y+1.5}]:[])],
        ceilingAt:(x,z)=>{const level=t.waterAt(x,z)?.level;return Math.min(regionalWaterCeiling(x,z,level),...(model.cityLife.roadSurface?.sampleLayers(x,z,true)||[]).filter(q=>q.y>=level-.03).map(q=>q.y-.58))}});
      swimVisuals=createSwimVisuals(model.scene,swimNav);return swimNav;
    }
    const localRegional=regional(state.x,state.z)&&!capitalRiverSwimArea(state.x,state.z,model?.terrainProfile,LIMITS);
    if(swimNav&&swimRegion===localRegional)return swimNav;
    swimVisuals?.dispose();swimNav=swimVisuals=null;swimRegion=localRegional;
    if(localRegional){
      swimNav=createRegionalSwimNavigation(continent,{walkFloor:pedestrianFloor,boxes:(p,r)=>[...regionSolids(p,r+1),...(state.parkedRide?[parkedRideBounds(state.parkedRide)]:[])]});
      if(swimNav)swimVisuals=createSwimVisuals(model.scene,swimNav);return swimNav;
    }
    if(!model?.terrainProfile||!model.organicTerrain?.ground)return null;
    const t=model.terrainProfile,bedAt=createRenderedBedSampler(model.organicTerrain.ground,model.organicTerrain.stats.grid,t),docks=marinaBoatObstacles(MARINA_DECKS,t.cfg.waterLevels.sea);
    const riverDomain=capitalRiverSwimTerrain(t,LIMITS);
    swimNav=createSwimNavigation({terrain:riverDomain.terrain,bounds:riverDomain.bounds,bedAt,walkFloor:pedestrianFloor,
      boxes:(p,r)=>[...staticQuery().near(p.x,p.z,r+1),...regionSolids(p,r+1),...docks,...(marine?.boatState?[{minX:marine.boatState.x-(Math.abs(Math.sin(marine.boatState.yaw))*2.1+Math.abs(Math.cos(marine.boatState.yaw))*.825),maxX:marine.boatState.x+(Math.abs(Math.sin(marine.boatState.yaw))*2.1+Math.abs(Math.cos(marine.boatState.yaw))*.825),minZ:marine.boatState.z-(Math.abs(Math.cos(marine.boatState.yaw))*2.1+Math.abs(Math.sin(marine.boatState.yaw))*.825),maxZ:marine.boatState.z+(Math.abs(Math.cos(marine.boatState.yaw))*2.1+Math.abs(Math.sin(marine.boatState.yaw))*.825),minY:marine.boatState.y-.45,maxY:marine.boatState.y+1.5}]:[])],
      ceilingAt:(x,z)=>Math.min(Infinity,...(model.cityLife.roadSurface?.sampleLayers(x,z,true)||[]).filter(q=>q.y>=t.waterAt(x,z)?.level-.03).map(q=>q.y-.58))});
    swimVisuals=createSwimVisuals(model.scene,swimNav);return swimNav;
  }
  function enterSwim(){
    if(phase4Mode||rideMode!=='walk'||phase!=='flying'){toast('Switch to Walk and approach a clear waterfront first.');return}
    const p=prepareSwim()?.entry(state);if(!p){toast('No safe water entry here. Walk closer to an open bank or pontoon.');return;}
    closeDialog();clearInput();clearBodyAction(state);swimReturnCamera=cameraMode;cameraMode=2;verifiedPlayer(PA.ENTER_SWIM);Object.assign(state,p,{walking:false,rideMode:'swim',groundSpeed:0});if(waterDomain)swimRegion=waterDomain.ownerAt(state.x,state.z)==='regional-water';
    automatic=null;marineGuide=false;transition=null;firstFrame=true;resetLook(true);setMenu(false);syncControlHud();canvas.focus({preventScroll:true});toast('Swimming · Q to dive, E to surface · F to leave near shore');
  }
  function leaveSwim(){
    if(rideMode!=='swim')return;const p=swimNav?.exit(state);if(!p){toast('Surface and swim beside an accessible bank or pontoon before leaving.');return;}
    closeDialog();clearInput();verifiedPlayer(PA.LEAVE_SWIM);Object.assign(state,p,{rideMode:'walk',walking:true,vx:0,vz:0,vy:0,groundSpeed:0,height:4.4});delete state.waterline;delete state.waterKind;delete state.swimBlocked;cameraMode=swimReturnCamera;q('[data-camera]').textContent=CAMERA_MODES[cameraMode];firstFrame=true;resetLook(true);setMenu(false);syncControlHud();canvas.focus({preventScroll:true});toast('Back on foot.');
  }
  function swimDialog(){
    const w=document.createElement('div'),p=document.createElement('p'),b=document.createElement('button');w.append(p,b);
    if(rideMode==='swim'){p.textContent='Surface near a clear bank or pier before stepping out. Diving is limited to the real surveyed seabed.';b.dataset.leaveSwim='';b.textContent='Leave water';on(b,'click',leaveSwim)}
    else {p.textContent='First-person swimming in existing city waters and physically streamed regional lakes, rivers and coastal waters. Walk close to a clear bank or pontoon, then enter. Q dives; E surfaces; WASD or touch to swim. Shallow and blocked water is restricted.';b.dataset.enterSwim='';b.textContent='Enter water from here';on(b,'click',enterSwim);const g=document.createElement('button');g.textContent='Go to West Marina';g.dataset.swimGuide='';w.append(g);on(g,'click',()=>prepareMarine().then(m=>{if(m&&!disposed)guideMarina()}));
    if(continent)for(const bank of regionalSwimDestinations(worldTerrain())){const go=document.createElement('button');go.dataset.swimBank=bank.id;if(bank.id==='woodland-swim-bank')go.dataset.woodlandSwimGuide='';go.textContent='Explore '+bank.waterName;w.append(go);on(go,'click',()=>routeFromPhone(bank))}}
    showDialog('Water exploration',w);
  }
  async function prepareMarine(){
    if(marine)return marine;if(!marineRequest)marineRequest=import('./boat-runtime.js').then(({createBoatRuntime})=>{
      if(disposed||phase==='error')return null;
      marine=createBoatRuntime(model,{tier:governor.tier,waterDomain:physicalWaterDomain(),regionalCeilingAt:regionalWaterCeiling,queryBoxes:b=>[...staticQuery().rect(b.minX,b.minZ,b.maxX,b.maxZ),...regionSolids({x:(b.minX+b.maxX)/2,z:(b.minZ+b.maxZ)/2,y:state.y},Math.max(b.maxX-b.minX,b.maxZ-b.minZ)/2+1)]});
      return marine;
    }).catch(e=>{marineRequest=null;if(!disposed&&phase!=='error')toast('Boat unavailable: '+(e.message||'retry later'));return null});
    return marineRequest;
  }
  function boardBoat(){if(phase4Mode){toast('End the current optional challenge first.');return;}
    if(!marine||rideMode!=='walk'||!['flying','landed'].includes(phase))return;
    const boarded=marine.board(state);if(!boarded){toast('Walk onto the occupied dock beside the motor launch.');return;}
    closeDialog();clearInput();state=boarded;verifiedPlayer(PA.BOARD_BOAT);marineGuide=false;automatic=null;transition=null;firstFrame=true;setMenu(false);syncControlHud();toast('Motor launch · follow the coastal route; low river bridges are closed.');
  }
  function exitBoat(){
    if(rideMode!=='boat'||!marine)return;
    const onFoot=marine.disembark(state,pedestrianFloor);
    if(!onFoot){toast('Stop at West Marina or the Coastal Mansion guest berth to disembark.');return;}
    closeDialog();clearInput();state={...freshFlight(),...onFoot};verifiedPlayer(PA.LEAVE_BOAT);firstFrame=true;setMenu(false);syncControlHud();toast('Back on the waterfront pontoon.');
  }
  function guideMarina(){if(phase4Mode){toast('End the current optional challenge first.');return;}
    if(!marine||waterborne())return;
    if(!['flying','landed','takingoff'].includes(phase))return;
    if(phase==='landed'){closePanel();freeLanding=null;landedPad=null;}
    closeDialog();clearInput();state.walking=false;walkingReturn=false;transition=null;marineGuide=true;
    const target=marine.layout.shore;travel={from:{...state},to:target,elapsed:0,clearance:routeClearance(state,target)};automatic=target;verifiedPlayer(PA.START_TRAVEL);travel.revision=player.snapshot().revision;
    q('.fast-travel').hidden=false;q('[data-travel-label]').textContent='Flying to West Marina';q('[data-travel-skip]').hidden=true;q('[data-route]').textContent='Flying to shore';canvas.focus({preventScroll:true});
  }
  function guideVilla(){if(phase4Mode){toast('End the current optional challenge first.');return;}
    if(!model?.villa||waterborne()||!['flying','landed','takingoff'].includes(phase))return;
    if(phase==='landed'){closePanel();freeLanding=null;landedPad=null;}
    closeDialog();clearInput();state.walking=false;walkingReturn=false;transition=null;marineGuide=false;
    const target=model.villa.site.target;travel={from:{...state},to:target,elapsed:0,clearance:routeClearance(state,target)};automatic=target;verifiedPlayer(PA.START_TRAVEL);travel.revision=player.snapshot().revision;
    q('.fast-travel').hidden=false;q('[data-travel-label]').textContent='Flying to Coastal Mansion';q('[data-travel-skip]').hidden=false;canvas.focus({preventScroll:true});
  }
  function guideForest(){if(phase4Mode){toast('End the current optional challenge first.');return;}
    if(!model?.forestCabin||waterborne()||!['flying','landed','takingoff'].includes(phase))return;
    if(phase==='landed'){closePanel();freeLanding=null;landedPad=null;}
    closeDialog();clearInput();state.walking=false;walkingReturn=false;transition=null;marineGuide=false;
    const x=model.forestCabin.site.x+3.5,z=model.forestCabin.site.z+14.2,h=model.terrainProfile.heightAt(x,z);
    const target={id:'mountain-forest',name:'Forest Cabin',x,z,arrivalY:Math.max(4.4,h+4.0)};
    travel={from:{...state},to:target,elapsed:0,clearance:Math.max(72,routeClearance(state,target))};automatic=target;verifiedPlayer(PA.START_TRAVEL);travel.revision=player.snapshot().revision;
    q('.fast-travel').hidden=false;q('[data-travel-label]').textContent='Flying to Forest Cabin';q('[data-travel-skip]').hidden=false;canvas.focus({preventScroll:true});
  }
  function boatDialog(){
    const w=document.createElement('div'),p=document.createElement('p'),b=document.createElement('button');w.append(p,b);
    if(rideMode==='boat'){p.textContent='West Marina and southern estuary are open. The two low river bridges cannot be passed. You can moor at West Marina or the Coastal Mansion guest berth. Stop and step onto the pontoon.';b.textContent='Disembark at dock';b.dataset.boatExit='';on(b,'click',exitBoat);showDialog('Motor launch',w);return}
    p.textContent='Original motor launch · West Marina. Fly to the dry shore, switch to Walk, follow the middle pier to its boarding gangway, then board. The sea and lower estuary are connected; Lakefront is separate.';
    b.textContent='Preparing original boat…';b.disabled=true;showDialog('Water sports / Marina',w);
    prepareMarine().then(async m=>{
      if(!m||!await m.ready||disposed){if(!disposed){b.textContent='Boat asset unavailable';p.textContent='Could not load the original motor launch. Return to the normal simulator and retry.';}return}
      if(!b.isConnected)return;b.disabled=false;b.textContent='Fly to Marina shore';b.dataset.boatGuide='';on(b,'click',guideMarina);
      if(model?.villa){const home=document.createElement('button');home.textContent='Fly to Coastal Mansion';home.dataset.villaGuide='';w.append(home);on(home,'click',guideVilla)}
      const board=document.createElement('button');board.textContent='Board at gangway';board.dataset.boatBoard='';w.append(board);on(board,'click',()=>{if(rideMode==='walk'){boardBoat()}else toast('Land or switch to Walk, then approach the gangway.')});
    });
  }
  on(q('[data-ride]'),'click',rideDialog);
  function wardrobeDialog(){
    const w=document.createElement('div'),p=document.createElement('p');
    p.textContent='Choose Gurzant’s original outfit and pagg. Your choice is saved on this device. The character appears when walking or driving the sports car, off-road 4×4, trail bike, motorcycle, bicycle or motor launch.';
    w.append(p);const make=(caption,items,current,key)=>{const label=document.createElement('label'),select=document.createElement('select');label.textContent=caption;select.dataset[key]='';select.setAttribute('aria-label',caption);for(const [value,text] of Object.entries(items)){const option=document.createElement('option');option.value=value;option.textContent=text;select.append(option)}select.value=current;label.append(select);w.append(label);return select};
    const outfit=make('Outfit',WARDROBE_OUTFITS,progress.wardrobe.outfit,'wardrobeOutfit'),pagg=make('Pagg colour',WARDROBE_PAGGS,progress.wardrobe.paggColor,'wardrobePagg');
    const status=document.createElement('p');status.setAttribute('role','status');status.dataset.wardrobeStatus='';status.textContent=rides?.wardrobeStatus==='loading'?'Preparing your current wardrobe…':'Choose any pairing.';w.append(status);
    const apply=document.createElement('button');apply.textContent='Apply wardrobe';apply.dataset.wardrobeApply='';w.append(apply);on(apply,'click',()=>{
      progress.wardrobe=normalizeWardrobe({outfit:outfit.value,paggColor:pagg.value});persist();rides?.setWardrobe(progress.wardrobe);closeDialog();toast((progressSaved?'Wardrobe saved · ':'Wardrobe applied for this session · ')+WARDROBE_OUTFITS[progress.wardrobe.outfit]+' / '+WARDROBE_PAGGS[progress.wardrobe.paggColor]);
    });showDialog('Gurzant / Wardrobe',w)
  }
  on(q('[data-wardrobe]'),'click',wardrobeDialog);
  function endZoneIntro(){zoneIntro=null;q('.zone-cinematic').hidden=true}
  on(q('[data-skip-zone]'),'click',()=>{endZoneIntro();if(controlsActive())canvas.focus({preventScroll:true})});
  // Keep one designed first-arrival title, but it is informational only: no
  // phase change, camera cut, frozen controls or HUD loss while free-flying.
  function startZoneIntro(d){zoneSeen.add(d.id);zoneIntro={d,elapsed:0};q('[data-zone-title]').textContent=d.name;q('[data-zone-event]').textContent=d.id==='village'&&stars(progress)>=2?'Baraat & kite festival unlocked':d.id==='drinks'&&stars(progress)>=3?'Street concert unlocked':d.id==='contact'&&stars(progress)>=5?'Rooftop fireworks unlocked':'Explore the real portfolio work';q('.zone-cinematic').hidden=false}
  let aoAttempted=false;
  function resetCanvasTarget(force=false){restoreCanvasTarget(renderer,lastViewportW,lastViewportH,{force})}
  function postprocessingSupported(){return !renderer?.extensions?.has||renderer.extensions.has('EXT_color_buffer_float')}
  function disposePostprocessing(){
    resetCanvasTarget(true);removeFailedPass(composer,aoPass);removeFailedPass(composer,bloom);removeFailedPass(composer,boostBlur);removeFailedPass(composer,outputPass);try{composer?.dispose()}catch{}aoPass=bloom=boostBlur=outputPass=composer=renderPass=null;
  }
  async function queueAO(){
    if(aoAttempted||governor.tier!=='high'||!renderer?.capabilities?.isWebGL2||!postprocessingSupported()||!composer||disposed)return;aoAttempted=true;
    try{const {GTAOPass}=await import('three/addons/postprocessing/GTAOPass.js');if(disposed||!composer||governor.tier!=='high')return;
      aoPass=new GTAOPass(model.scene,model.camera,overlay.clientWidth,overlay.clientHeight);aoPass.blendIntensity=.42;
      aoPass.updateGtaoMaterial({radius:2.1,thickness:.45,distanceFallOff:1,samples:8,screenSpaceRadius:false});
      aoPass.updatePdMaterial({samples:8,radius:3});composer.insertPass(aoPass,1);resize(true);
    }catch(e){console.warn('Optional ambient occlusion skipped',e?.message);resetCanvasTarget(true);removeFailedPass(composer,aoPass);aoPass=null;}
  }
  function queueHighGraphics(delay=6500){
    clearTimeout(graphicsTimer);if(governor.tier==='low')return;if(!QUALITY_SETTINGS[governor.tier].post){graphicsTimer=setTimeout(()=>{if(!disposed&&governor.tier==='medium')model?.enableHDR?.()},delay);return}if(composer){queueAO();return}
    graphicsTimer=setTimeout(()=>{if(disposed||!QUALITY_SETTINGS[governor.tier].post||!model||composer)return;if(!postprocessingSupported()){governor.choose('medium');q('[data-quality]').value='medium';applyGraphics('medium');return}try{model.enableHDR?.();composer=new EffectComposer(renderer);renderPass=new RenderPass(model.scene,model.camera);bloom=new UnrealBloomPass(new T.Vector2(overlay.clientWidth,overlay.clientHeight),.17,.31,.97);outputPass=new OutputPass();composer.addPass(renderPass);composer.addPass(bloom);boostBlur=createBoostMotionBlurPass();composer.addPass(boostBlur);composer.addPass(outputPass);resize(true);queueAO()}catch(e){console.warn('Optional high graphics skipped',e?.message);disposePostprocessing()}},delay);
  }
  function renderFrame(scene,camera){
    // Immediate photo/transit/ride switches can render outside the regular
    // camera update. Never carry the high drone near plane into another mode.
    if(scene===model?.scene&&(phase!=='flying'||rideMode!=='drone'||cameraMode!==0||firstFrame||elapsed<cameraTransitionUntil)&&camera.near!==DEFAULT_NEAR){camera.near=DEFAULT_NEAR;camera.updateProjectionMatrix();}
    if(scene===model?.scene){winterSurface?.update(camera.position,elapsed);astraSnow?.update(camera.position,elapsed,cycleWeather);astraRamp?.update(camera.position);}
    const draw=()=>{
    const info=renderer?.info,autoReset=info?.autoReset,aggregate=debugEnabled&&typeof info?.reset==='function';if(aggregate){info.autoReset=false;info.reset()}
    try{
    if(scene===model?.scene){if(rideMode==='swim')planar?.suspend('Swim presentation uses local water');else planar?.update(camera,{tier:governor.tier,now:performance.now()});}
    if(!lite&&composer&&renderPass&&rideMode!=='swim'){
      renderPass.scene=scene;renderPass.camera=camera;boostBlur?.update({enabled:!!progress.boostblur,boost:phase==='flying'&&controlsActive()&&boostActive(),speed:Math.hypot(state.vx||0,state.vz||0),mode:rideMode,quality:governor.tier,reducedMotion:window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches||false,interior:scene!==model.scene});if(aoPass){aoPass.scene=scene;aoPass.camera=camera;aoPass.enabled=governor.tier==='high'&&scene===model.scene&&camera.position.y<38;}
      const override=scene.overrideMaterial,autoClear=renderer.autoClear;
      const recover=()=>{scene.overrideMaterial=override;if(autoClear!==undefined)renderer.autoClear=autoClear;resetCanvasTarget(true)};
      try{resetCanvasTarget();composer.render();return}catch(e){console.warn('AIR graphics fallback',e?.message);recover();if(aoPass?.enabled){removeFailedPass(composer,aoPass);aoPass=null;try{composer.render();return}catch{recover()}}governor.choose('low');q('[data-quality]').value='low';applyGraphics('low');recover();}
    }resetCanvasTarget();renderer.render(scene,camera);
    }finally{if(aggregate)info.autoReset=autoReset;model?.restoreRenderStreams?.()}
    };
    // Native direct Low/Medium rendering owns its initial matrix update.
    // No mirror/composer/swim callback may read a stale rebased tree; such
    // paths and injected CPU renderers preserve the eager update contract.
    const rendererOwnsSceneMatrices=renderer instanceof T.WebGLRenderer&&!composer&&governor.tier!=='high'&&rideMode!=='swim'&&!camera.parent;
    const drawWorld=()=>continent&&scene===model?.scene?withFloatingOrigin(scene,camera,draw,{rendererOwnsSceneMatrices}):draw();
    return scene===model?.scene&&rideMode==='swim'&&swimVisuals?swimVisuals.render(drawWorld,{sky:model.sky,waterMaterial:swimRegion?continent?.regionalWaterMaterial:model.waterMaterial,underwater:camera.position.y<state.waterline-.06,waterKind:state.waterKind}):drawWorld();
  }


  // Each voluntary optional challenge owns exactly one movement/controller.
  // It never shares the legacy air-game mission record or score.
  function phase4Traffic(){return phase4Mode==='street'?streetRace?.traffic?.()||[]:phase4Mode==='arcade'?arcadeRuntime?.traffic?.(state)||[]:[]}
  function finishPhase4(reason='cancelled'){
    ++phase4Epoch;const active=phase4Mode;if(active&&!phase4Reported)life.recordEvent('mission-failed',{id:active==='street'?'street-race':'fictional-arcade',runId:phase4Run});if(phase4Ticket)life.cancelChallenge(phase4Ticket);phase4Ticket=null;phase4Mode=null;streetRace?.cancel();streetRace=null;streetPresentation?.dispose();streetPresentation=null;streetSnapshot=null;streetHudBuilder=null;arcadeRuntime?.dispose();arcadeRuntime=null;delete state.externalTraffic;delete overlay.dataset.phase4Mode;
    q('[data-street-race-hud]').hidden=true;q('[data-arcade-hud]').hidden=true;lastPhase4Hud=-Infinity;
    if(active&&reason==='cancelled'){clearInput();toast('Challenge ended · free exploration resumed');canvas.focus({preventScroll:true})}
  }
  function clearLegacyForPhase4(){
    stopWildlife();race=null;delivery=null;huntActive=false;cancelGameMission();gameScene?.reset();ui.game.hidden=true;automatic=null;clearInput();
  }
  function openStreetRace(){
    if(phase4Mode){toast('End the current challenge first.');return}
    if(phase!=='flying'||waterborne()){toast('Return to outdoor exploration before starting the street race.');return}
    const wrap=document.createElement('div'),p=document.createElement('p'),b=document.createElement('button'),status=document.createElement('p');
    p.textContent='AIR Ring Circuit · 3 rivals on the existing surveyed roads. Start moves your character to a verified clear race grid in the existing car. Ordinary traffic and road collisions remain active. No real-world race or prize.';
    const laps=document.createElement('select');laps.setAttribute('aria-label','Race laps');for(const n of [1,2,3,4]){const o=document.createElement('option');o.value=String(n);o.textContent=n+' lap'+(n===1?'':'s');laps.append(o)}laps.value='2';
    b.textContent='Start race at grid';b.dataset.streetStart='';status.setAttribute('role','status');wrap.append(p,laps,b,status);
    on(b,'click',async()=>{const token=++phase4Epoch;b.disabled=true;status.textContent='Checking actual road grid…';let next,presenter;try{
      const [{buildStreetRaceCourse,createStreetRace},{createStreetRacePresentation,streetRaceHud}]=await Promise.all([import('./street-race.js'),import('./street-race-presenter.js')]);
      if(disposed||token!==phase4Epoch||phase!=='flying'||phase4Mode||!b.isConnected||ui.dialog.hidden)return;
      if(!physics){status.textContent='Enhanced physics not ready. Try again after loading.';return}
      const course=buildStreetRaceCourse(model.organicLaneNetwork);if(!course||!player.can(PA.SWITCH_RIDE,{verified:true,rideMode:'car'}).ok){status.textContent='Verified race grid unavailable.';return}
      next=createStreetRace(course,{laps:Number(laps.value),surfaceAt:groundRideSurface,nearbyStatic:nearbyRideBoxes,trafficAt:p=>model.cityLife.trafficNear(p),physics,weather:()=>q('[data-weather]').value,nearestRoad:p=>closestRoad({...p,levelAware:true}),signalAllows:rideSignalAllows,onRule:e=>{if(e.car==='street-race-player')rideRule(e.reason)},onImpact:event=>{if(event.other)model.cityLife.impactTraffic?.(event.other.id,event.npcSide,event.impact);audio?.effect('impact',{speed:event.impact,surface:event.other?'vehicle':'building'})}});
      if(!next.restart({playerDamage:rideMode==='car'?state.rideDamage:null})){status.textContent=next.snapshot().failure||'Race grid currently occupied. Try again.';next.cancel();return}
      presenter=createStreetRacePresentation(model.scene,{course,quality:governor.tier,onError:()=>{}});if(!presenter){next.cancel();status.textContent='Could not prepare race vehicles.';return}
      clearLegacyForPhase4();state={...freshFlight(),...next.player,walking:false,rideMode:'car'};verifiedPlayer(PA.SWITCH_RIDE,{rideMode:'car'});streetRace=next;streetPresentation=presenter;streetHudBuilder=streetRaceHud;streetSnapshot=next.snapshot();phase4Mode='street';phase4Run++;phase4Reported=false;life.recordEvent('mission-start',{id:'street-race',runId:phase4Run});phase4Ticket=life.beginChallenge('street-race',()=>next.snapshot()).ticket||null;if(phase4Ticket)persist();overlay.dataset.phase4Mode='street';state.externalTraffic=next.externalTraffic();firstFrame=true;resetLook(true);closeDialog();setMenu(false);lastPhase4Hud=-Infinity;refreshPhase4(performance.now());toast('Street race · wait for countdown');
    }catch(e){next?.cancel();presenter?.dispose();status.textContent='Race unavailable: '+String(e?.message||e).slice(0,110)}finally{if(b.isConnected)b.disabled=false}});showDialog('AIR / Street race',wrap)
  }
  on(q('[data-street-restart]'),'click',()=>{
    if(phase4Mode!=='street'||!streetRace)return;
    if(!streetRace.restart({playerDamage:state.rideDamage})){toast(streetRace.snapshot().failure||'Race grid occupied; end and retry.');return}
    if(!phase4Reported)life.recordEvent('mission-failed',{id:'street-race',runId:phase4Run});if(phase4Ticket)life.cancelChallenge(phase4Ticket);phase4Run++;phase4Reported=false;const activeRace=streetRace;life.recordEvent('mission-start',{id:'street-race',runId:phase4Run});phase4Ticket=life.beginChallenge('street-race',()=>activeRace.snapshot()).ticket||null;if(phase4Ticket)persist();clearInput();Object.assign(state,streetRace.player);state.externalTraffic=streetRace.externalTraffic();firstFrame=true;resetLook(true);lastPhase4Hud=-Infinity;refreshPhase4(performance.now());
  });
  on(q('[data-street-cancel]'),'click',()=>finishPhase4());
  function openWildlifeJournal(note=''){
    if(phase4Mode){toast('End the current optional challenge first.');return}
    const w=document.createElement('div'),p=document.createElement('p'),status=document.createElement('p'),start=document.createElement('button'),guide=document.createElement('button');
    const j=wildlifeJournal(progress);p.textContent=note||'Fictional woodland journal: observe three different deer from a comfortable distance. Walk quietly, photograph from 8–27 metres; no pursuit or harm. Existing forest cabin area only.';
    status.textContent=j.recorded+'/'+j.total+' sightings'+(j.complete?' · complete':j.active?' · active':'');start.dataset.wildlifeStart='';start.textContent=j.complete?'Journal complete':j.active?'Stop journal':'Start / resume journal';start.disabled=j.complete;guide.textContent='Visit Forest Cabin';guide.dataset.wildlifeTravel='';
    on(start,'click',()=>{if(j.active){stopWildlife();closeDialog();return}clearLegacyForPhase4();beginWildlifeJournal(progress);wildlifeEpoch++;wildlifeTicket=life.beginChallenge('wildlife-photo',()=>wildlifeJournal(progress)).ticket||null;persist();closeDialog();toast('Wildlife photo journal active · use Photo when a deer is in view')});
    on(guide,'click',()=>{closeDialog();guideForest()});w.append(p,status,start,guide);showDialog('AIR / Wildlife photo journal',w)
  }
  function wildlifePhotoCandidate(){
    if(phase!=='flying'||rideMode!=='walk'||phase4Mode||!model?.localLife)return null;
    const c=model.localLife.sightingCandidate(state,progress);if(!c)return null;model.camera.updateMatrixWorld(true);const projected=new T.Vector3(c.x,c.y+.7,c.z).project(model.camera);if(![projected.x,projected.y,projected.z].every(Number.isFinite)||Math.abs(projected.x)>.85||Math.abs(projected.y)>.85||projected.z< -1||projected.z>1)return null;
    const eye=model.camera.position.toArray(),target=[c.x,c.y+.7,c.z];if([...staticQuery().movement(model.camera.position,{x:c.x,y:c.y+.7,z:c.z},.1),...visualCameraBoxes(state,target,eye,.1)].some(b=>{const t=segmentHit(eye,target,b,.02);return t!==null&&t<.94}))return null;return c
  }
  function openArcadeInfo(){
    const w=document.createElement('div'),p=document.createElement('p');p.textContent='Optional make-believe token-and-tag game, OFF by default. No real shop, actual money, real-world evasion instructions or injury. Visit the fictional Music Room through the Night District landing panel and choose Fictional token arcade.';w.append(p);showDialog('AIR / Fictional arcade',w);
  }
  function arcadeCheckpointClear(c){
    if(!c||!model||!['x','y','z'].every(k=>Number.isFinite(c[k])))return false;
    walkBuildings.sync(model.colliders||emptyBounds);const bs=[...walkBuildings.near(c.x,c.z,3),...walkProps.near(c.x,c.z,3),...(model.cityLife.pedestrianObstacles?.(c)||[])];
    const spawn=safeWalkSpawn({...c,walking:true,rideMode:'walk'},bs,pedestrianFloor,0);return !!spawn&&Math.hypot(spawn.x-c.x,spawn.z-c.z)<.02&&Math.abs(spawn.y-c.y)<.43;
  }
  on(q('[data-arcade-start]'),'click',()=>{
    if(phase!=='interior'||interiorId!=='music'||phase4Mode)return;
    const w=document.createElement('div'),p=document.createElement('p'),label=document.createElement('label'),check=document.createElement('input'),levels=document.createElement('select'),b=document.createElement('button'),status=document.createElement('p');
    p.textContent='Pure game fiction: take one pretend token and play a timed tag challenge against up to three cartoon patrols. Ends on tag, timer or cancel. No real crime, money, injuries or weapons.';check.type='checkbox';check.dataset.arcadeConsent='';label.append(check,document.createTextNode(' I want to play the fictional arcade'));levels.setAttribute('aria-label','Arcade difficulty');for(const i of [1,2,3]){const o=document.createElement('option');o.value=String(i);o.textContent='Level '+i;levels.append(o)}b.textContent='Start fictional challenge';b.dataset.arcadeConfirm='';b.disabled=true;status.setAttribute('role','status');w.append(p,label,levels,b,status);on(check,'change',()=>b.disabled=!check.checked);
    on(b,'click',async()=>{if(!check.checked||phase!=='interior'||interiorId!=='music'||phase4Mode)return;const token=++phase4Epoch;b.disabled=true;status.textContent='Checking nearby safe street…';let candidate;
      try{const {createArcadeRuntime}=await import('./fictional-arcade-runtime.js');if(disposed||token!==phase4Epoch||phase!=='interior'||interiorId!=='music'||!b.isConnected||ui.dialog.hidden)return;
        candidate=createArcadeRuntime(model,{canRespawn:arcadeCheckpointClear});if(!candidate){status.textContent='Arcade unavailable here.';return}
        // Exit existing fictional room, using the current verified street return or
        // a normal local walk-mode transition from its district panel. No arbitrary
        // coordinates, no fabricated physical doorway.
        closeDialog();exitInterior();if(rideMode!=='walk')setRide('walk');
        if(phase!=='flying'||rideMode!=='walk'||!arcadeCheckpointClear(state)){candidate.dispose();toast('No safe walkable checkpoint at this room. Try another time.');return}
        const checkpoint={x:state.x,y:state.y,z:state.z,yaw:state.yaw};const result=candidate.start({fictionalConsent:true,shop:'music',player:state,safeCheckpoint:checkpoint,difficulty:Number(levels.value)});
        if(!result.ok){candidate.dispose();toast('Arcade start unavailable: '+result.reason);return}
        clearLegacyForPhase4();arcadeRuntime=candidate;phase4Mode='arcade';phase4Run++;phase4Reported=false;life.recordEvent('mission-start',{id:'fictional-arcade',runId:phase4Run});phase4Ticket=life.beginChallenge('fictional-arcade',()=>candidate.snapshot()).ticket||null;if(phase4Ticket)persist();overlay.dataset.phase4Mode='arcade';state.externalTraffic=candidate.externalTraffic();lastPhase4Hud=-Infinity;refreshPhase4(performance.now());
      }catch(e){candidate?.dispose();if(b.isConnected)status.textContent='Arcade unavailable.';else toast('Arcade unavailable.');}finally{if(b.isConnected)b.disabled=!check.checked}
    });showDialog('AIR / Fictional token arcade',w)
  });
  on(q('[data-arcade-cancel]'),'click',()=>finishPhase4());
  function stepArcade(dt){
    if(!arcadeRuntime||phase4Mode!=='arcade')return;
    const snap=arcadeRuntime.update(dt,{player:state,paused:false});state.externalTraffic=arcadeRuntime.externalTraffic();
    if(snap.phase==='complete'){
      const outcome=snap.outcome;phase4Reported=true;life.recordEvent(outcome==='escape'?'arcade-finish':'arcade-tag');life.recordEvent(outcome==='escape'?'mission-complete':'mission-failed',{id:'fictional-arcade',runId:phase4Run});if(phase4Ticket&&outcome==='escape'){const reward=life.completeChallenge(phase4Ticket);if(reward.ok)persist()}if(outcome==='tagged'){const checkpoint=arcadeRuntime.safeRespawn();if(checkpoint){Object.assign(state,checkpoint,{vx:0,vz:0,walking:true});firstFrame=true;resetLook(true)}}
      finishPhase4('complete');toast(outcome==='tagged'?'Arcade complete · tagged safely.':'Arcade complete · timer finished.');
    }
  }
  function refreshPhase4(now){
    const active=controlsActive();q('[data-street-race-hud]').hidden=phase4Mode!=='street'||!active;q('[data-arcade-hud]').hidden=phase4Mode!=='arcade'||!active;
    if(phase4Mode==='street'&&streetRace){
      streetSnapshot=streetRace.snapshot();if(!phase4Reported&&streetSnapshot.phase==='finished'){phase4Reported=true;life.recordEvent(streetSnapshot.failure?'mission-failed':'mission-complete',{id:'street-race',runId:phase4Run});if(phase4Ticket){const reward=life.completeChallenge(phase4Ticket);life.cancelChallenge(phase4Ticket);phase4Ticket=null;if(reward.ok){persist();toast('Race complete · +'+reward.amount+' fictional play tokens')}}}streetPresentation?.update(streetSnapshot,elapsed,{quality:governor.tier,time:sceneTime(),weather:q('[data-weather]').value});
    }
    if(now-lastPhase4Hud<110)return;lastPhase4Hud=now;
    if(phase4Mode==='street'&&streetSnapshot){const s=streetHudBuilder?.(streetSnapshot,streetRace.course);if(s){q('[data-street-status]').textContent=s.phase==='countdown'?'Race starts in '+s.countdown:s.phase==='finished'?(s.failure?'Race ended':'Race finished'):'Street race · '+(s.position||'–')+'/'+s.total;q('[data-street-detail]').textContent='Lap '+s.lap+'/'+s.laps+' · gate '+s.checkpoint+'/'+s.checkpoints+' · '+s.elapsed.toFixed(1)+'s · '+s.damage+'% damage'+(s.failure?' · '+s.failure:'')}}
    if(phase4Mode==='arcade'&&arcadeRuntime){const s=arcadeRuntime.snapshot();q('[data-arcade-status]').textContent='Fictional arcade · Level '+s.wantedLevel;q('[data-arcade-detail]').textContent=Math.ceil(s.remainingSeconds)+'s left · pretend token and tag'}
  }

  function updateGameHud(now,force=false){
    if(!force&&now-lastObjectiveUpdate<(mobile?130:90))return;lastObjectiveUpdate=now;
    const mounts=model?.cityDetails?.campaignMounts||[];if(mounts.length!==posterMountCount){posterMountCount=mounts.length;posterLocations=objectivePosterViewpoints(mounts,posters)}
    const objective=getGameObjective({state,race,delivery,hunt:huntActive,posters,progress,posterLocations}),h=ui.game;
    h.hidden=!!phase4Mode||!objective||!controlsActive();if(!objective)return;
    ui.gameStatus.textContent=objective.label+' · '+objective.count+'/'+objective.total+(objective.kind==='race'?' · '+((now-race.start)/1000).toFixed(1)+'s':'');
    const airOnly=objective.kind==='race'||objective.kind==='delivery',paused=airOnly&&rideMode!=='drone';
    const move=!paused&&objective.kind==='race'&&objective.vertical>=1.1?' · Rise '+Math.round(objective.vertical)+'m':!paused&&objective.kind==='race'&&objective.vertical<=-1.1?' · Lower '+Math.round(-objective.vertical)+'m':'';
    q('[data-objective-detail]').textContent=paused?'Return to drone to continue':objective.detail+(Number.isFinite(objective.distance)?' · '+Math.round(objective.distance)+'m':'')+move;
    q('[data-objective-score]').textContent=gameScore(progress).points+' pts · '+(progressSaved?'device saved':'session only');const arrow=q('[data-objective-arrow]');arrow.hidden=paused||!Number.isFinite(objective.arrowDegrees);if(!arrow.hidden)arrow.style.transform='rotate('+Math.round(objective.arrowDegrees)+'deg)';
  }
  on(q('[data-game-cancel]'),'click',()=>{cancelGameMission();race=null;delivery=null;huntActive=false;q('.game-hud').hidden=true;});
  function launchRace(){if(phase4Mode){toast('End the current optional challenge first.');return;}if(!['flying','landed','takingoff','interior'].includes(phase)){toast('Finish travelling before starting a race.');return}if(waterborne()){toast('Leave water before entering an air race.');return}closeDialog();if(phase==='interior')exitInterior();if(phase==='landed')closePanel();clearInput();outdoorMotion.clear();automatic=null;travel=null;transition=null;marineGuide=false;freeLanding=null;landedPad=null;landingPreview=null;landingDenied=null;lastLandingProbe=0;walkingReturn=false;q('.fast-travel').hidden=true;q('[data-travel-skip]').hidden=false;q('[data-route]').textContent='Fly to district';verifiedPlayer(PA.START_RACE);state={...freshFlight(),...RACE_START,height:RACE_START.y};firstFrame=true;resetLook(true);setMenu(false);race=startRace(performance.now());delivery=null;huntActive=false;startGameMission('race',{race,progress});toast('Fly through the orange rings');updateGameHud(performance.now(),true)}
  function launchDelivery(){if(phase4Mode){toast('End the current optional challenge first.');return;}if(waterborne()){toast('Leave water before flying delivery missions.');return}closeDialog();if(phase==='interior')exitInterior();
    // Delivery cargo and completion belong to the drone; use the regular, local
    // ride transition for a visitor starting from a car, cycle, bike or on foot.
    if(rideMode!=='drone')setRide('drone');else if(phase==='landed')takeoff();
    if(!['flying','takingoff'].includes(phase)){toast('Finish travelling before starting a delivery.');return}
    clearInput();automatic=null;const candidates=DISTRICTS.filter(d=>(districtProjects[d.id]||[]).some(p=>p.image));if(!candidates.length){toast('No delivery destinations available.');return}const start=gameScore(progress).counts.delivery%candidates.length;const d=candidates.slice(start).concat(candidates.slice(0,start)).find(d=>distanceToPad(state,d)>6)||candidates[start];delivery={item:districtProjects[d.id].find(p=>p.image),target:d,done:false};race=null;huntActive=false;startGameMission('delivery',{delivery,progress});toast('Carry '+delivery.item.name+' to '+d.name);updateGameHud(performance.now(),true)}
  function hunt(){if(phase4Mode){toast('End the current optional challenge first.');return;}const canHunt=posters.some(p=>!progress.posters.includes(p.id));const wrap=document.createElement('div');const p=document.createElement('p');p.textContent='Frame the artwork on one of ten real city billboards from nearby (within 22 m). Aim at the picture, then download the photo to collect it. '+progress.posters.length+'/'+posters.length+' collected.';wrap.append(p);const list=document.createElement('ul');for(const x of posters){const l=document.createElement('li');l.textContent=(progress.posters.includes(x.id)?'Collected · ':'To find · ')+x.name+' / '+DISTRICTS.find(d=>d.id===x.zone).name;list.append(l)}wrap.append(list);const start=document.createElement('button');start.textContent=canHunt?'Start exploring':'Return to city';wrap.append(start);on(start,'click',()=>{if(canHunt){race=null;delivery=null;huntActive=true;startGameMission('poster',{progress})}closeDialog();updateGameHud(performance.now(),true)});showDialog('Poster hunt',wrap)}
  // The challenge is physically activated from the disco dance floor. Room
  // stays rendered behind the lightweight keyboard/touch control panel.
  function dance(){if(phase4Mode){toast('End the current optional challenge first.');return;}if(danceVenueAt())return startDance();const wrap=document.createElement('div'),p=document.createElement('p');p.textContent='Visit the Night District disco, Cedar Central Park’s Courtyard Steps or Harvest Lantern Circle, walk onto the marked dance floor, and press E or tap the prompt. The original club ambience pauses for a short metronome round; you can play silently. Cedar’s stage is beside the central park’s north footpath; Harvest’s circle is inside the residential green, connected to its central walk. No real soundtrack is loaded.';wrap.append(p);if(phase==='flying'){const b=document.createElement('button');b.textContent='Fly to Night District';on(b,'click',()=>{closeDialog();selected=DISTRICTS.find(d=>d.id==='drinks')||selected;syncDistrictSelect();setRoute();});wrap.append(b);}showDialog('AIR Night Session',wrap);}
  function danceClock(){return last??performance.now()}
  function danceVenueAt(){if(phase==='interior'&&interiorId==='disco'&&interior?.danceContext())return 'disco';if(phase==='flying'&&rideMode==='walk'){if(cedarCivic?.danceContext(state))return 'cedar';if(harvestTown?.danceContext(state))return 'harvest';}return null;}
  function startDance(){const venue=danceVenueAt();if(!venue||phase4Mode)return false;danceVenue=venue;q('[data-dance-mute]').textContent=muted?'Unmute':'Mute';q('[data-dance-mute]').setAttribute('aria-pressed',String(muted));clearInput();danceRound=createDanceRound(danceClock(),venue==='cedar'?{steps:FOLK_DANCE_PATTERN}:venue==='harvest'?{steps:HARVEST_DANCE_PATTERN}:undefined);q('[data-dance-hud] .air-dance-head b').textContent=venue==='cedar'?'Courtyard Steps':venue==='harvest'?'Harvest Lantern Circle':'Night Session';q('[data-dance-hud]').setAttribute('aria-label',venue==='cedar'?'Courtyard Steps challenge':venue==='harvest'?'Harvest Lantern Circle challenge':'Night Session step challenge');danceFrame=danceRound.snapshot();lastDanceCue=-1;danceSaved=false;overlay.classList.add('air-dancing');q('[data-dance-hud]').hidden=false;audio?.danceMode?.(true);q('[data-room-interact]').hidden=true;renderDance(danceFrame);canvas.focus({preventScroll:true});return true;}
  function stopDance(focus=true){if(!danceRound)return;danceRound=null;danceFrame=null;danceVenue=null;lastDanceCue=-1;danceSaved=false;audio?.danceMode?.(false);overlay.classList.remove('air-dancing');q('[data-dance-hud]').hidden=true;lastVenueRefresh=-Infinity;clearInput();if(focus){syncControlHud();canvas.focus({preventScroll:true})}}
  function renderDance(s){if(!s)return;const title=s.done?'Round complete':s.countdown?'Ready in '+s.countdown:s.direction==='left'?'LEFT STEP':'RIGHT STEP',cue=q('[data-dance-cue]');textIfChanged(cue,title);textIfChanged(q('[data-dance-beat-label]'),s.done?'Best '+(danceVenue==='cedar'?progress.bestFolkDance:danceVenue==='harvest'?progress.bestHarvestDance:progress.bestDance)+'/'+DANCE_MAX:s.countdown?'Watch the cue':s.now?'NOW':s.window?'Step now':'Wait for cue');textIfChanged(q('[data-dance-score]'),s.points+' / '+DANCE_MAX+' · '+s.judged+'/'+s.total+' steps · streak '+s.combo);textIfChanged(q('[data-dance-result]'),s.result);q('[data-dance-hud]').dataset.window=s.now?'perfect':s.window?'good':'idle';const fill=q('[data-dance-progress]');fill.value=s.progress;q('[data-dance-left]').disabled=s.done;q('[data-dance-right]').disabled=s.done;q('[data-dance-replay]').hidden=!s.done;}
  function updateDance(now){if(!danceRound)return;danceFrame=danceRound.snapshot(now);if(danceFrame.cueIndex!==null&&danceFrame.cueIndex!==lastDanceCue){lastDanceCue=danceFrame.cueIndex;if(danceFrame.cueFresh&&!danceFrame.done)audio?.effect('dance-beat');}if(danceFrame.done&&!danceSaved){danceSaved=true;const field=danceVenue==='cedar'?'bestFolkDance':danceVenue==='harvest'?'bestHarvestDance':'bestDance';progress[field]=Math.max(progress[field]||0,danceFrame.points);persist();audio?.danceMode?.(false);}renderDance(danceFrame);}
  function tapDance(direction){if(!danceRound||danceRound.done)return;const result=danceRound.tap(direction,danceClock());danceFrame=result;renderDance(result);}
  on(q('[data-dance-left]'),'click',()=>tapDance('left'));on(q('[data-dance-right]'),'click',()=>tapDance('right'));on(q('[data-dance-replay]'),'click',startDance);on(q('[data-dance-back]'),'click',()=>stopDance(true));
  function attention(){const wrap=document.createElement('div'),note=document.createElement('p');note.textContent='Choose what you noticed first. Correct focal points are pending Gurzant’s own art-direction answer key; no correctness score is invented.';wrap.append(note);const select=document.createElement('select');for(const p of projects.filter(x=>x.image)){const o=document.createElement('option');o.textContent=p.name;o.value=p.id;select.append(o)}wrap.append(select);const art=document.createElement('img');art.className='photo-preview';wrap.append(art);const inp=document.createElement('input');inp.placeholder='What stood out first?';inp.setAttribute('aria-label','First focal point');wrap.append(inp);const save=document.createElement('button');save.textContent='Save observation';wrap.append(save);function choose(){const p=projects.find(x=>x.id===select.value);art.src=p.image;art.alt=p.name+' artwork';inp.value=progress.observations[p.id]||''}on(select,'change',choose);choose();on(save,'click',()=>{if(inp.value.trim()){progress.observations[select.value]=inp.value.trim().slice(0,180);persist();toast(progressSaved?'Observation saved · answer key pending':'Observation retained for this session only')}});showDialog('What did you notice first?',wrap)}
  function openGameHub(launch=false){
    const go=fn=>{closeDialog();fn()};const content=buildGameHub(document,{mobile,launch,score:gameScore(progress).points,muted,bind:(el,fn)=>on(el,'click',fn),onRace:()=>go(launchRace),onDelivery:()=>go(launchDelivery),onPoster:()=>go(hunt),onExplore:()=>{closeDialog();canvas.focus({preventScroll:true})},onMute:()=>{q('[data-mute]').click();return muted},onRewards:()=>go(rewardPanel),extras:launch?[]:[...(race&&!race.done?[['Restart ring race',()=>go(launchRace)]]:delivery&&!delivery.done?[['Restart delivery',()=>go(launchDelivery)]]:[]),['Dance',()=>go(dance)],['What did you notice first?',()=>go(attention)]]});
    if(!launch){const row=document.createElement('div');row.className='air-hub-extras';const road=document.createElement('button');road.textContent='Street race';road.dataset.streetRace='';on(road,'click',openStreetRace);const arc=document.createElement('button');arc.textContent='Fictional arcade';arc.dataset.arcadeInfo='';on(arc,'click',openArcadeInfo);const wildlife=document.createElement('button');wildlife.textContent='Wildlife photo journal';wildlife.dataset.wildlifeJournal='';on(wildlife,'click',()=>openWildlifeJournal());row.append(road,arc,wildlife);content.append(row)}
    showDialog(launch?'Play your way':'AIR / Games',content);q('[data-dialog]').classList.add('air-start-dialog');
  }
  function maybeLaunchHub(){if(!launchHubPending||phase!=='flying')return;launchHubPending=false;openGameHub(true);}
  function games(){openGameHub(false);}
  on(q('[data-games]'),'click',games);
  function rewardPanel(){const w=document.createElement('div'),p=document.createElement('p'),r=rewards(progress);p.textContent='AIR points: '+gameScore(progress).points+' · Race +100 once · Delivery +50 · Poster +25 · Stamp/secret +10. Zone stamps: '+progress.stamps.length+'/'+(DISTRICTS.length+1)+' · Secrets: '+progress.secrets.length+'/3';w.append(p);const list=document.createElement('ul');progress.stamps.forEach(id=>{const l=document.createElement('li');l.textContent=available().find(d=>d.id===id)?.name||id;list.append(l)});w.append(list);
    const colors=document.createElement('select');colors.setAttribute('aria-label','Drone colour');for(const val of ['original','orange','mint','black']){const o=document.createElement('option');o.value=val;o.textContent=val;o.disabled=val!=='original'&&!r.colours;colors.append(o)}colors.value=progress.colour;w.append(colors);on(colors,'change',()=>{progress.colour=colors.value;persist()});
    const trail=document.createElement('button');trail.textContent=r.trail?'Light trail · '+(progress.trail?'On':'Off'):'Light trail · 5 stamps';trail.disabled=!r.trail;w.append(trail);on(trail,'click',()=>{progress.trail=!progress.trail;persist();trail.textContent='Light trail · '+(progress.trail?'On':'Off')});
    const fire=document.createElement('button');fire.textContent=r.fireworks?'Rooftop fireworks':'Fireworks · 7 stamps';fire.disabled=!r.fireworks;w.append(fire);on(fire,'click',()=>{closeDialog();if(phase==='interior')exitInterior();if(phase==='landed')closePanel();selected=CONTACT;q('[data-district]').value=CONTACT.id;q('[data-time]').value='night';syncSceneTime();if(phase==='landed')applyPlayer(PA.DISMISS_PANEL);setRoute();toast('Fly to Hill Viewpoint for the rooftop fireworks')});showDialog('AIR / Rewards',w)}
  on(q('[data-rewards]'),'click',rewardPanel);

  on(canvas,'pointerdown',e=>{
    if(!movementActive()||lookDrag)return;
    if(e.pointerType==='mouse'&&e.button!==0)return;
    const r=canvas.getBoundingClientRect();if(e.pointerType!=='mouse'&&e.clientX<r.left+r.width*.48)return;
    e.preventDefault();lookDrag={id:e.pointerId,x:e.clientX,y:e.clientY,touch:e.pointerType!=='mouse'};lookEdge=0;canvas.setPointerCapture(e.pointerId);
  });
  on(canvas,'pointermove',e=>{
    if(!movementActive()||!lookDrag||lookDrag.id!==e.pointerId)return;
    e.preventDefault();const dx=e.clientX-lookDrag.x,dy=e.clientY-lookDrag.y;lookDrag.x=e.clientX;lookDrag.y=e.clientY;
    if(phase==='interior'){roomAngle=wrapAngle(roomAngle+dx*(lookDrag.touch ? .012 : .009));roomPitch=clamp(roomPitch-dy*.006,-.68,.68);return}
    if(lookDrag.touch){swipeYaw-=dx*.012;lookPitch=clamp(lookPitch+dy*.006,-.50,.50)}
    else{lookYaw-=dx*.009;lookPitch=clamp(lookPitch+dy*.006,-.60,.60);const r=canvas.getBoundingClientRect();lookEdge=e.clientX<r.left+24?1:e.clientX>r.right-24?-1:0}
  });
  function endLook(e){if(lookDrag&&e.pointerId===lookDrag.id){lookDrag=null;lookEdge=0;lookYaw=wrapAngle(lookYaw)}}
  for(const event of ['pointerup','pointercancel','lostpointercapture'])on(canvas,event,endLook);
  on(canvas,'wheel',e=>{if(!controlsActive()||rideMode!=='drone')return;e.preventDefault();changeHeight(-Math.sign(e.deltaY)*.8);},{passive:false});
  on(canvas,'webglcontextlost',e=>{e.preventDefault();error('WebGL stopped responding. Every project is still available on the normal portfolio.');});
  const joystick=q('.flight-joystick');
  function joystickMove(e){
    const r=joystick.getBoundingClientRect(), x=(e.clientX-r.left-r.width/2)/(r.width*.37),z=(e.clientY-r.top-r.height/2)/(r.height*.37);
    const n=Math.max(1,Math.hypot(x,z));touch={x:x/n,z:z/n};if(rideMode==='walk')autoTouchRun=touchSprint(touch,autoTouchRun);
    q('.flight-stick').style.transform='translate(calc(-50% + '+touch.x*r.width*.30+'px),calc(-50% + '+touch.z*r.height*.30+'px))';
  }
  on(joystick,'pointerdown',e=>{if(!movementActive()||joystickId!==null||(e.pointerType==='mouse'&&e.button!==0))return;e.preventDefault();automatic=null;cruiseTarget=null;joystickId=e.pointerId;joystick.setPointerCapture(e.pointerId);joystickMove(e);});
  on(joystick,'pointermove',e=>{if(movementActive()&&e.pointerId===joystickId){e.preventDefault();joystickMove(e)}});
  for(const event of ['pointerup','pointercancel','lostpointercapture'])on(joystick,event,e=>{if(e.pointerId===joystickId){joystickId=null;touch={x:0,z:0};autoTouchRun=false;q('.flight-stick').style.transform='translate(-50%,-50%)';}});
  for(const [selector,value] of [['[data-up]',1],['[data-down]',-1]]){
    const b=q(selector);
    const syncHeight=()=>heightButton=clamp([...heightPointers.values()].reduce((n,p)=>n+p.value,0),-1,1);
    on(b,'pointerdown',e=>{if(!controlsActive()||!['drone','swim'].includes(rideMode)||(e.pointerType==='mouse'&&e.button!==0))return;e.preventDefault();b.setPointerCapture(e.pointerId);heightPointers.set(e.pointerId,{button:b,value});syncHeight()});
    for(const event of ['pointerup','pointercancel','lostpointercapture'])on(b,event,e=>{if(heightPointers.get(e.pointerId)?.button===b){heightPointers.delete(e.pointerId);syncHeight()}});
    // Keyboard activation remains accessible without creating a latched touch.
    on(b,'click',e=>{if(e.detail===0&&controlsActive()){if(rideMode==='drone')changeHeight(value*.8);else if(rideMode==='swim')swimNav?.step(state,{vertical:value},.1)}});
  }
  const unlocked=()=>visited.size>=DISTRICTS.length;
  function regionalDestinations(){return continent?CONTINENT_DESTINATIONS.map(namedHarvestDestination).filter(d=>Number.isFinite(d.x)&&Number.isFinite(d.z)).map(d=>({...d,id:d.id||d.name.toLowerCase().replace(/[^a-z0-9]+/g,'-'),regional:true,arrivalY:localFloor(d.x,d.z)+7})):[]}
  const available=()=>[...DISTRICTS,CONTACT];
  const map=q('.flight-map-plot'),cityMap=makeCityMap(document);map.prepend(cityMap.svg);
  for(const button of qa('[data-map-cmd]'))on(button,'click',()=>{if(!regionMap)return;const cmd=button.dataset.mapCmd;if(cmd==='fit')regionMap.fit();else if(cmd==='locate')regionMap.locate();else regionMap.zoom(cmd==='in'?2:.5);});
  const mapFuture=q('[data-map-future]');on(mapFuture,'change',()=>regionMap?.setFutureVisible(mapFuture.checked));
  const mapRange=q('[data-map-range]');on(mapRange,'input',()=>{if(regionMap){const f=Number(mapRange.value)/1000;regionMap.setSpan(regionMap.maxSpan*(regionMap.minSpan/regionMap.maxSpan)**f);}});

  function point(p,el){const xy=mapPercent(p.x,p.z);styleIfChanged(el,'left',xy.left+'%');styleIfChanged(el,'top',xy.top+'%')}
  let waterRoute=null,villaWaterRoute=null;
  function syncMarineMap(){
   if(!marine)return;
   if(!waterRoute){const ns='http://www.w3.org/2000/svg';waterRoute=document.createElementNS(ns,'polyline');waterRoute.setAttribute('stroke','#d6f8ef');waterRoute.setAttribute('fill','none');waterRoute.setAttribute('stroke-width','1.65');waterRoute.setAttribute('stroke-dasharray','3 4');waterRoute.setAttribute('points',marine.layout.route.map(p=>p.join(',')).join(' '));cityMap.svg.append(waterRoute);
    const dock=document.createElementNS(ns,'circle');dock.setAttribute('cx',String(marine.layout.boat.x));dock.setAttribute('cy',String(marine.layout.boat.z));dock.setAttribute('r','4');dock.setAttribute('fill','#ff9948');dock.setAttribute('stroke','#fff5db');cityMap.svg.append(dock);
    const guest=marine.berths.find(b=>b.id==='villa');if(guest){villaWaterRoute=document.createElementNS(ns,'polyline');for(const [k,v] of Object.entries({stroke:'#d6f8ef',fill:'none','stroke-width':'1.65','stroke-dasharray':'3 4',points:[[-214,245],[guest.boat.x-10,guest.boat.z],[guest.boat.x,guest.boat.z]].map(q=>q.join(',')).join(' ')}))villaWaterRoute.setAttribute(k,v);cityMap.svg.append(villaWaterRoute);const mark=dock.cloneNode();mark.setAttribute('cx',String(guest.boat.x));mark.setAttribute('cy',String(guest.boat.z));const title=document.createElementNS(ns,'title');title.textContent='Coastal Mansion guest berth';mark.append(title);cityMap.svg.append(mark)}

   }
   attrIfChanged(waterRoute,'display',rideMode==='boat'?'inline':'none');if(villaWaterRoute)attrIfChanged(villaWaterRoute,'display',rideMode==='boat'?'inline':'none');
  }
  function syncDistrictSelect(){const select=q('[data-district]');const stale=select.querySelector('[data-regional-route]');if(stale&&stale.value!==selected.id)stale.remove();if(!Array.from(select.options).some(o=>o.value===selected.id)){const opt=document.createElement('option');opt.value=selected.id;opt.textContent=selected.name;opt.dataset.regionalRoute='';select.append(opt);}select.value=selected.id;}
  function renderMap(){
    const select=q('[data-district]');select.replaceChildren();
    map.querySelectorAll('.flight-map-pad').forEach(el=>el.remove());
    for(const p of [...DISTRICTS,CONTACT]){
      const locked=false;const b=document.createElement('button');b.className='flight-map-pad';b.dataset.pad=p.id;b.textContent=visited.has(p.id)?'✓':p.letter;b.title=p.name+(locked?' – visit all districts to unlock':'');b.setAttribute('aria-label',b.title);b.disabled=locked;b.style.setProperty('--pad-color',p.color);point(p,b);map.append(b);
      on(b,'click',()=>{if(waterborne()){toast('Leave water first to fly to other districts.');return}marineGuide=false;selected=p;select.value=p.id;automatic=null;cityMap.guide(state,selected);setMenu(true);toast('Destination selected · Fly to district to travel')});
      const opt=document.createElement('option');opt.value=p.id;opt.textContent=p.name+(visited.has(p.id)?' ✓':locked?' · locked':'');opt.disabled=locked;select.append(opt);
    }
    syncDistrictSelect();
    q('[data-visited]').textContent=visited.size+'/'+(DISTRICTS.length+1);
  }
  renderMap();
  function finishTravel(){if(!travel||travel.to.id==='marina'&&travel.elapsed<FAST_TRAVEL_SECONDS||!player.can(PA.FINISH_TRAVEL,{verified:true,expectedRevision:travel.revision}).ok)return;const dest=travel.to;state={...freshFlight(),x:dest.x,z:dest.z,y:dest.regional?dest.arrivalY:4.4,height:dest.regional?dest.arrivalY:4.4,yaw:headingToward(travel.from,dest)};if(dest.id==='coastal-home'&&model?.villa){state.yaw=headingToward(state,model.villa.site);toast('Coastal Mansion reached · land in the driveway. B1 parking ramp is on the south side.');}if((dest.id==='harvest-town-square'||dest.id===WEST_MARKET_CENTRE.id||dest.id.startsWith('sylvan-')||woodlandHamlets?.destinations.some(q=>q.id===dest.id))&&Number.isFinite(dest.yaw))state.yaw=dest.yaw;if(woodlandHamlets?.destinations.some(q=>q.id===dest.id))toast(dest.name+' · use the real footpaths and connected local roads.');if(dest.id==='mountain-forest'){state.y=state.height=dest.arrivalY;toast('Forest Cabin reached · land on clear ground or switch to Walk.');}if(dest.id==='mountain-reservoir-bank'){state.yaw=-2.9718342730097955;toast('Mountain Reservoir · land on the surveyed dry north bank, then walk or swim.');}if(dest.id===CORAL_HOTEL.id){state.yaw=CORAL_HOTEL.yaw;toast('Coral Haven Retreat · land in the clear forecourt, then walk through the open reception entrance.');}const swimBank=regionalSwimBank(dest.id);if(swimBank){state.yaw=swimBank.yaw;toast(swimBank.waterName+' shore · switch to Walk, then Swim / dive. Only physically loaded clear water is swimmable.');}if(dest.id.startsWith('apex-expressway')){state.yaw=dest.yaw;toast('Apex Expressway · switch to a road vehicle, normal throttle for high speed on the clear straight lane; Boost is optional. Slow for each end.');}if(dest.id==='marina'){const h=model.terrainProfile.heightAt(dest.x,dest.z);state.y=state.height=Math.max(4.4,h+3.5);state.yaw=Math.PI/2;q('[data-travel-skip]').hidden=false;toast('Marina shore reached · switch to Walk and follow the middle pier.');}verifiedPlayer(PA.FINISH_TRAVEL,{expectedRevision:travel.revision});travel=null;automatic=null;firstFrame=true;zoneSeen.add(dest.id);q('.fast-travel').hidden=true;q('[data-route]').textContent='Fly to district';setMenu(false);canvas.focus({preventScroll:true})}
  function routeClearance(from,to){let h=Math.max(22,...(model?.colliders||[]).map(b=>b.maxY+2.2));if(continent&&(to.regional||regional(from.x,from.z))){for(let i=0;i<=96;i++){const f=i/96;h=Math.max(h,localFloor(from.x+(to.x-from.x)*f,from.z+(to.z-from.z)*f)+60)}}return h;}
  function setRoute(){if(phase4Mode){toast('End the current optional challenge first.');return;}if(waterborne()||marineGuide&&travel){toast('Return to the Marina dock before flying to another district.');return}marineGuide=false;if(phase==='landed'&&freeLanding){closePanel();freeLanding=null;applyPlayer(PA.DISMISS_PANEL);state.height=state.y}if(!['flying','takingoff','autofly'].includes(phase))return;artwork?.near(state,selected);state.walking=false;walkingReturn=false;travel={from:{...state},to:selected,elapsed:0,clearance:routeClearance(state,selected)};automatic=selected;transition=null;clearInput();verifiedPlayer(PA.START_TRAVEL);travel.revision=player.snapshot().revision;q('.fast-travel').hidden=false;q('[data-travel-label]').textContent='Flying to '+selected.name;q('[data-route]').textContent='Skip / arrive';canvas.focus({preventScroll:true});return true}
  on(q('[data-travel-skip]'),'click',finishTravel);
  on(q('[data-avenue]'),'click',()=>{
    if(waterborne()){toast('Leave water before flying to Palm Avenue.');return}
    if(!['flying','takingoff','landed','autofly'].includes(phase))return;
    if(phase==='landed'){closePanel();freeLanding=null;applyPlayer(PA.DISMISS_PANEL)}
    closeDialog();clearInput();state.walking=false;walkingReturn=false;automatic=null;transition=null;
    const target={...AVENUE.center,id:'palm-avenue',name:AVENUE.name};
    travel={from:{...state},to:target,elapsed:0,clearance:routeClearance(state,target)};verifiedPlayer(PA.START_TRAVEL);travel.revision=player.snapshot().revision;
    q('.fast-travel').hidden=false;q('[data-travel-label]').textContent='Flying to '+AVENUE.name;q('[data-route]').textContent='Skip / arrive';canvas.focus({preventScroll:true});
  });

  on(q('[data-district]'),'change',e=>{if(waterborne()){e.target.value=selected.id;return}marineGuide=false;selected=available().find(d=>d.id===e.target.value)||(selected.id===e.target.value?selected:PAD);syncDistrictSelect();automatic=null;q('[data-route]').textContent='Fly to district'});
  on(q('[data-route]'),'click',()=>{if(travel){if(travel.to.id!=='marina')finishTravel()}else if(rideMode==='swim')toast('Surface and swim to a safe bank first.');else if(rideMode==='boat')toast('Follow the shoreline to a marked berth at West Marina or Coastal Mansion.');else if(marineGuide)guideMarina();else setRoute()});
  const dayCycle=createDayCycle();let cyclePreset='sunset',cycleWeather='clear';
  const sceneTime=()=>q('[data-time]').value==='cycle'?cyclePreset:q('[data-time]').value;
  function syncSceneTime(){
    const choice=q('[data-time]').value,w=q('[data-weather]').value;dayCycle.set(choice);
    const sample=dayCycle.sample();cyclePreset=sample.preset;cycleWeather=w;model?.environment(cyclePreset,w);winterSurface?.setWeather(w);
    if(choice==='cycle')model?.setDayCycleBlend?.(sample,w);
  }
  function tickSceneTime(rawDt,active){
    if(dayCycle.mode!=='cycle')return;const sample=dayCycle.tick(rawDt,active);if(!sample)return;
    const w=q('[data-weather]').value;
    if(sample.preset!==cyclePreset||w!==cycleWeather){cyclePreset=sample.preset;cycleWeather=w;model?.environment(cyclePreset,w);winterSurface?.setWeather(w);}
    model?.setDayCycleBlend?.(sample,w);
  }
  for(const el of [q('[data-time]'),q('[data-weather]')])on(el,'change',syncSceneTime);
  function openPanel(expectedRevision){
    if(phase4Mode)return;
    if(disposed||!landedPad||!['landing','flying','landed'].includes(phase))return;freeLanding=null;if(phase==='landing')verifiedPlayer(PA.FINISH_LANDING,{expectedRevision});else if(phase==='flying'&&rideMode==='walk')verifiedPlayer(PA.WALK_PANEL);else if(phase!=='landed')return;automatic=null;outdoorMotion.clear();panelMotionPlayers.splice(0).forEach(p=>p.stop());
    visited.add(landedPad.id);stamp(progress,landedPad.id);persist();
    renderMap();q('#flight-panel-title').textContent=landedPad.name+'.';q('[data-panel-description]').textContent=landedPad.description+(unlocked()?' · Explorer milestone!':'');
    const grid=q('.flight-projects');grid.replaceChildren();
    const activeMission=missions.find(m=>m.id===progress.mission&&m.district===landedPad.id);
    if(activeMission){const task=document.createElement('article');task.className='flight-contact';const h=document.createElement('h3');h.textContent='Mission / '+activeMission.name;const p=document.createElement('p');p.textContent=activeMission.brief+' Documented role: '+activeMission.role;task.append(h,p);grid.append(task)}
    if(landedPad.id==='village'){const n=document.createElement('article');n.className='flight-contact';n.innerHTML='<h3>Heritage Quarter</h3><p>An original scenic district inspired by Punjab. No additional portfolio project is claimed here.</p><a href="/about/">About Gurzant</a>';grid.append(n)}
    if(landedPad===CONTACT){const article=document.createElement('article');article.className='flight-contact';article.innerHTML='<h3>Make something worth noticing.</h3><p>Gurzant Singh · Creative Lead &amp; Brand Strategist</p><a href="/contact/">Contact Gurzant <svg class="flight-link-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M6 18 18 6M7 6h11v11"/></svg></a><a href="https://www.linkedin.com/in/gurzantsinghere/">Connect on LinkedIn <svg class="flight-link-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M6 18 18 6M7 6h11v11"/></svg></a>';grid.append(article)}
    for(const item of districtProjects[landedPad.id]||[]){
      const article=document.createElement('article');article.className='flight-project';
      if(item.image){const img=document.createElement('img');img.loading='lazy';img.decoding='async';img.alt=item.name+' portfolio artwork';img.src=item.image;article.append(img)}
      else {const cover=document.createElement('div');cover.className='flight-brief';cover.textContent='briefvora.';article.append(cover)}
      const desc=document.createElement('div'),name=document.createElement('h3'),role=document.createElement('p'),link=document.createElement('a');
      name.textContent=item.name;role.textContent=item.role;link.href=item.url;link.innerHTML='View case study <svg class="flight-link-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M6 18 18 6M7 6h11v11"/></svg>';desc.append(name,role,link);const review=document.createElement('button');review.textContent=progress.reviewed.includes(item.id)?'Reviewed':'Mark work explored';review.disabled=progress.reviewed.includes(item.id);desc.append(review);on(review,'click',()=>{reviewMission(progress,item.id);if(progress.mission===item.id)progress.mission=null;persist();review.textContent='Reviewed';review.disabled=true;toast('Creative stars: '+stars(progress)+'/5');audio?.effect('arrival')});
      if(item.video){const player=createInlineMotion(item,{on,muted,volume:Number(q('[data-volume]').value),beforePlay:()=>panelMotionPlayers.forEach(p=>p.stop())});panelMotionPlayers.push(player);desc.append(player.details);
       if(item.motionUrl){const motion=document.createElement('a');motion.href=item.motionUrl;motion.textContent='View motion work';desc.append(motion)}}
      article.append(desc);grid.append(article);
    }
    const facilities=document.createElement('article');facilities.className='flight-contact';const h=document.createElement('h3');h.textContent='Explore this district';facilities.append(h);const list=landedPad.id==='village'?['house']:landedPad.id==='studio'?['studio','gallery','music','cafe']:landedPad.id==='drinks'?['disco','music','cafe']:landedPad.id==='contact'?['cafe']:landedPad.id==='food'?['cafe']:[];
    list.push(...careerRooms(landedPad.id));
    if(list.includes('cafe')){const journal=document.createElement('a');journal.href='/blog/';journal.textContent='Café menu / studio journal';facilities.append(journal)}
    for(const id of list){const info=INTERIORS.find(i=>i.id===id),b=document.createElement('button');b.textContent=info.name;if(careerState(progress).active&&nextCareerChapter(progress)?.room===id){b.classList.add('career-destination');b.setAttribute('title','Next career story destination')}facilities.append(b);on(b,'click',()=>enterInterior(id))}
    const mb=document.createElement('button');mb.textContent='Find metro station';facilities.append(mb);on(mb,'click',metroDialog);grid.append(facilities);
    q('.flight-panel').hidden=false; q('[data-takeoff]').firstChild.nodeValue=walkingReturn?'Return to street ':'Take off ';overlay.classList.add('is-landed');q('[data-takeoff]').focus({preventScroll:true});audio?.effect('arrival');
  }
  function closePanel(){panelMotionPlayers.splice(0).forEach(p=>p.stop());qa('.flight-panel video').forEach(v=>{v.pause();v.removeAttribute('src');v.load()});q('.flight-projects').replaceChildren();q('.flight-panel').hidden=true;q('.flight-hud').hidden=false;overlay.classList.remove('is-landed')}
  const probeRoof=createRoofLandingProbe({getScene:()=>model?.scene,getDrone:()=>model?.drone});
  function movingLandingBoxes(){return [...(model?.cityLife?.movingObstacles?.(state)||[]),...(model?.cityLife?.walkerObstacles?.(state)||[])]}
  function landingStillClear(target){
    const fixed=[...staticQuery().movement(state,target,LANDING_RADIUS),...regionSolids(target,8)],live=movingLandingBoxes();
    return clearLandingColumn(state,target,fixed,live)&&landingApproachClear(state,target,[...fixed,...live]);
  }
  function checkLanding(preview=false){if(model?.villa?.garage?.opening(state.x,state.z))return null;const terrain=worldTerrain(),support=regional(state.x,state.z)?{...terrain,...travelTerrain()}:terrain;return resolveLandingTarget(state,{terrain:support,staticBoxes:[...staticQuery().near(state.x,state.z,5+LANDING_RADIUS),...regionSolids(state,8)],movingBoxes:movingLandingBoxes(),pad:nearestPad(state,available()),probeRoof,preview,sampleRoadLayers:model?.cityLife?.roadSurface?.sampleLayers})}
  function labelLand(action,detail='',ready=true){const button=q('[data-land]'),label=action+' (Space)'+(detail?' · '+detail:'');if(button.firstChild.nodeValue!==action)button.firstChild.nodeValue=action;if(button.querySelector('small').textContent!==detail)button.querySelector('small').textContent=detail;if(button.getAttribute('aria-label')!==label){button.setAttribute('aria-label',label);button.title=label}if(button.dataset.ready!==String(ready))button.dataset.ready=String(ready);if(button.disabled!==!ready)button.disabled=!ready}
  // A failed exact descent test can include nine actual rooftop raycasts. Do
  // not repeat that work or interrupt flight with a warning on repeated clicks
  // at the same place. Movement or a short dynamic-obstacle retry rechecks it.
  function deniedHere(){return landingDenied&&performance.now()-landingDenied.at<500&&Math.hypot(state.x-landingDenied.x,state.z-landingDenied.z)<.12&&Math.abs(state.y-landingDenied.y)<.12}
  function land(){
    if(phase!=='flying'||rideMode!=='drone'||!controlsActive())return;
    if(deniedHere())return;
    const t=checkLanding(false);if(!t){landingDenied={x:state.x,y:state.y,z:state.z,at:performance.now()};landingPreview=null;lastLandingProbe=0;labelLand('Land','',false);return}
    landingDenied=null;
    state.walking=false;walkingReturn=false;landedPad=t.pad||null;freeLanding=t.pad?null:t;if(t.pad)selected=t.pad;automatic=null;clearInput();verifiedPlayer(PA.START_LANDING);q('[data-land]').hidden=true;
    transition={revision:player.snapshot().revision,elapsed:0,duration:Math.max(1.65,Math.min(5.5,(state.y-t.y)/7)),from:{...state},to:{x:t.x,z:t.z,y:t.y},landingTarget:t};audio?.effect('land');
  }
  function takeoff(){if(phase!=='landed')return;const free=freeLanding;closePanel();clearInput();if(rideMode==='walk'){walkingReturn=false;state.walking=true;applyPlayer(PA.TAKEOFF);firstFrame=true;canvas.focus({preventScroll:true});return}
    state.walking=false;applyPlayer(PA.TAKEOFF);const to={x:free?.x??landedPad?.x??state.x,z:free?.z??landedPad?.z??state.z,y:Math.max(free?.takeoffY??4.4,state.y+2.6)};freeLanding=null;q('[data-land]').hidden=true;labelLand('Land');
    transition={revision:player.snapshot().revision,elapsed:0,duration:1.25,from:{...state},to};audio?.effect('takeoff');canvas.focus({preventScroll:true})}
  function finishFreeLanding(expectedRevision){verifiedPlayer(PA.FINISH_LANDING,{expectedRevision});automatic=null;q('.flight-panel').hidden=true;q('.flight-hud').hidden=false;overlay.classList.remove('is-landed');labelLand('Take off',freeLanding?.label||'Landed');q('[data-land]').hidden=false;q('[data-land]').focus({preventScroll:true});audio?.effect('arrival');}
  on(q('[data-land]'),'click',()=>activateContext({intent:'land-tap'}));on(q('[data-takeoff]'),'click',takeoff);
  let lastViewportW=0,lastViewportH=0,lastRatio=0;
  function resize(force=false){
    const rect=viewport.sync();if(!renderer||!model)return;
    const w=Math.max(1,rect.width),h=Math.max(1,rect.height),ratio=budget.pixelRatio(w,h,window.devicePixelRatio||1,governor.tier);
    if(force===true||w!==lastViewportW||h!==lastViewportH||Math.abs(ratio-lastRatio)>.015){
      lastViewportW=w;lastViewportH=h;lastRatio=ratio;renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);
      if(composer){composer.setPixelRatio(ratio);composer.setSize(w,h);if(aoPass)aoPass.setSize(Math.max(128,Math.ceil(w*ratio*.67)),Math.max(128,Math.ceil(h*ratio*.67)))}
      interior?.resize(w,h);model.camera.aspect=w/h;model.camera.near=DEFAULT_NEAR;model.camera.updateProjectionMatrix();
    }
  }
  on(window,'resize',resize);
  on(window,'orientationchange',()=>{clearInput();resize();firstFrame=true});
  if(window.visualViewport){on(window.visualViewport,'resize',resize);on(window.visualViewport,'scroll',resize)}
  on(document,'visibilitychange',()=>{last=null;pacer.reset();governor.resetWindow();if(document.hidden)clearInput();else{firstFrame=true;resize()}});
  // Terrain lookup is static during flight, so bound a fine-grained camera cache.
  const floorCache=new Map();
  function cameraFloor(x,z){const terrain=worldTerrain();if(!terrain)return -.1;
    // Streamed geometry can change LOD. Cache only the retained static city floor.
    const sample=()=>Math.max(regional(x,z)?travelGroundHeight(x,z):terrain.heightAt(x,z),terrain.waterAt(x,z)?.level??-Infinity,capitalRoadside?.sample(x,z)?.y??-Infinity,astraShoulder?.sample(x,z)?.y??-Infinity);
    if(regional(x,z))return sample();
    const key=Math.round(x*8)+','+Math.round(z*8);let y=floorCache.get(key);if(y===undefined){y=sample();if(floorCache.size>768)floorCache.clear();floorCache.set(key,y)}return y;}
  function transitExterior(front,train){
    if(scenicMetroView?.view!=='outside')return front;
    return scenicExteriorPose({front,train,floorAt:cameraFloor,boxesNear:([x,y,z])=>{
      const eye={x,y,z},p=[x,y,z];
      return [...staticQuery().near(x,z,.8),...visualCameraBoxes(eye,p,p,1),...regionSolids(eye,2)];
    }})||front;
  }
  function transitArtwork(now){
    if(now-lastStream<=500)return;lastStream=now;
    prioritizeTransitArt(artwork,model?.cityDetails?.campaignMounts,state);
  }
  function frame(now){
    if(disposed||phase==='error')return;
    try{
    if(document.hidden){last=null;pacer.reset();simulationClock.reset();raf=requestAnimationFrame(frame);return}
    // Carry the scheduled deadline between callbacks. Measuring from the
    // previous actual draw causes persistent quantization loss on high-refresh
    // displays (e.g. 48 instead of 60 ideal draws/sec at 144Hz). Actual elapsed
    // draw time still feeds simulation and the graphics governor.
    if(!pacer.accept(now,budget.frameInterval())){raf=requestAnimationFrame(frame);return}
    syncControlHud();
    const rawDt=last===null?0:Math.max(0,(now-last)/1000),dt=Math.min(rawDt,.13);last=now;elapsed+=dt;
    if(rideMode!=='walk')clearBodyAction(state);else tickBodyAction(state,elapsed);syncBodyButtons();
    const activeFrame=!document.hidden&&(controlsActive()||roomControlsActive());tickSceneTime(rawDt,activeFrame||phase==='metro'||phase==='air-charter');regionalShuttle?.update(elapsed+regionalRailClockOffset,state);if(zoneIntro){zoneIntro.elapsed+=dt;if(!activeFrame||rideMode!=='drone'||zoneIntro.elapsed>=1.8)endZoneIntro()}if(budget.observeFrame(rawDt,activeFrame,governor.mode))resize();const performanceResult=governor.sample(rawDt,activeFrame,{scale:budget.scale});if(performanceResult){q('[data-fps]').textContent=performanceResult.fps+' FPS · '+performanceResult.tier;if(performanceResult.changed)applyGraphics(performanceResult.tier,true);else if(budget.observe(performanceResult.fps,governor.mode))resize()}
    if(!document.hidden){
      if(phase!=='flying')ui.game.hidden=true;
      if(phase==='interior'&&interior){
        ambientDust?.clear();outdoorMotion.clear();updateDance(now);interior.update(elapsed,{danceState:danceFrame,reducedMotion:matchMedia('(prefers-reduced-motion: reduce)').matches});
        const live=roomControlsActive()&&!danceRound,turn=Number(keys.has('arrowright'))-Number(keys.has('arrowleft')),ahead=Number(keys.has('w')||keys.has('arrowup'))-Number(keys.has('s')||keys.has('arrowdown')),side=Number(keys.has('d'))-Number(keys.has('a'));
        const f=live?(ahead||-touch.z):0,r=live?(side||touch.x):0,scale=(keys.has('shift')?4.5:2.7)*dt/Math.max(1,Math.hypot(f,r));
        if(!live)simulationClock.reset();
        const roomSteps=live?simulationClock.consume(rawDt):0;for(let i=0;i<roomSteps;i++){roomAngle=wrapAngle(roomAngle+turn*1.9*SIMULATION_STEP);const stepScale=((keys.has('shift')||mobile&&touchSprint(touch))?4.5:2.7)*SIMULATION_STEP/Math.max(1,Math.hypot(f,r));interior.walkView?.(roomAngle,f*stepScale,r*stepScale,roomPitch)}if(!roomSteps)interior.walkView?.(roomAngle,0,0,roomPitch);refreshVenueContext(now);renderFrame(interior.scene,interior.camera);if(now-lastAmbient>100||lastAmbientMode!=='interior'){lastAmbient=now;lastAmbientMode='interior';audio?.motor(0,false);audio?.ambient({club:interiorId==='disco'&&(!danceRound||danceRound.done)?1:0})}raf=requestAnimationFrame(frame);return}
      if(phase==='air-charter'&&charterRide){
        ambientDust?.clear();outdoorMotion.clear();const r=charterRide,t=Math.max(0,elapsed-r.startAt),p=charterPose(r.plan,t);
        if(t>0){r.departed=true;q('[data-charter-cancel]').hidden=true;}
        charterAircraft.update(p,dt);charterAircraft.root.userData.charterStage=p.stage;charterAircraft.root.userData.charterRemaining=p.remaining;
        Object.assign(state,{x:p.x,y:p.y,z:p.z,yaw:p.yaw,height:p.y,walking:false,rideMode:'walk',metroTime:elapsed+metroClockOffset});
        model.drone.visible=false;rides?.update(state,'walk',elapsed,true,null,{quality:governor.tier});
        const c=charterCamera(p,{side:r.side,terrain:worldTerrain(),ceilingAt:charterCeiling}),eye={x:c.position[0],y:c.position[1],z:c.position[2]},boxes=[...staticQuery().near(p.x,p.z,55),...regionSolids(p,55),...regionSolids(eye,4)];
        const eyePose=p.stage==='Scenic flight'?protectCinematicEye(c.position,boxes,cameraFloor):protectFlightCamera({state:{...p,y:p.y+2},wanted:c.position,target:c.target,boxes,floorAt:cameraFloor,mode:'drone'}).position;
        model.camera.position.fromArray(eyePose);model.camera.lookAt(...c.target);if(model.camera.fov!==c.fov){model.camera.fov=c.fov;model.camera.updateProjectionMatrix();}
        model.update(state,elapsed,model.camera);
        airfields?.update(state);harvestTrunk?.update(state);sylvanRoad?.update(state);sylvanTown?.update(state,elapsed,{quality:governor.tier,heightAboveGround:state.y-localFloor(state.x,state.z)});westCorridor?.update(state);westMarket?.update(state,elapsed);ridgeGreen?.update(state,elapsed,{quality:governor.tier,heightAboveGround:state.y-localFloor(state.x,state.z)});eastVillage?.update(state,elapsed,{quality:governor.tier,heightAboveGround:state.y-localFloor(state.x,state.z)});eastWorkyard?.update(state,elapsed,{quality:governor.tier,heightAboveGround:state.y-localFloor(state.x,state.z)});eastReach?.update(state);countryCorridor?.update(state);sandstoneDistricts?.update(state);caravanQuarter?.update(state);continent?.update(state,{frameToken:now});capitalArchitecture?.update(state,model.camera,{heightAboveGround:state.y-localFloor(state.x,state.z)});capitalRoadside?.update(state);cedarFrontages?.update(state);regionalFeatures?.update(state);regionalHotel?.update(state);sunsetPort?.update(state,elapsed);sunsetCity?.update(state,model.camera,{quality:governor.tier});cedarCivic?.update(state);harvestTown?.update(state);woodlandHamlets?.update(state,elapsed);regionalGrass?.update(state,elapsed,{heightAboveGround:state.y-localFloor(state.x,state.z)});regionalTraffic?.update(state,elapsed,{quality:governor.tier,heightAboveGround:state.y-localFloor(state.x,state.z)});
        regionalShuttle?.update(elapsed+regionalRailClockOffset,state);renderFrame(model.scene,model.camera);
        if(now-lastAmbient>100||lastAmbientMode!=='charter'){lastAmbient=now;lastAmbientMode='charter';audio?.motor(0,false);audio?.ambient({rain:q('[data-weather]').value==='rain'?1:0});}
        textIfChanged(q('[data-charter-status]'),p.finished?'At terminal stand · checking safe passenger exit':!r.departed?'Boarding '+r.plan.from.name+' · '+Math.ceil(Math.max(0,r.startAt-elapsed))+'s':p.stage+' → '+r.plan.to.name+' · '+Math.ceil(p.remaining)+'s · '+Math.round(p.speed*3.6)+' km/h');
        if(p.finished)finishCharter(false);raf=requestAnimationFrame(frame);return;
      }
      if(phase==='metro'&&ride?.line==='regional-shuttle'){
        ambientDust?.clear();outdoorMotion.clear();const clock=elapsed+regionalRailClockOffset,journey=regionalShuttle.journeyPose(ride,clock);
        if(!ride.aboard&&journey.stage!=='waiting'){ride.aboard=true;q('.metro-window').classList.remove('station-wait');q('[data-train-fastwait]').hidden=true;q('[data-train-arrive]').hidden=true;scenicMetroView=createScenicTransitView(q('.metro-window'),{cabin:journey.train?.bodyLength===10&&!!regionalShuttle.railcarVisuals,outside:true});scenicMetroView?.reset();syncAlightControl();toast('Train doors open · board at '+ride.from.name)}
        if(ride.aboard){const train=journey.train,front=(scenicMetroView?.view==='cabin'?scenicRailCabinPose({train}):null)||scenicRailPose({train,bodyLength:train.bodyLength||15,eyeHeight:1.85,lookAngle:scenicMetroView?.step(dt)})||journey,p=transitExterior(front,train);state.x=train.x;state.z=train.z;state.y=train.y;state.walking=false;model.camera.position.fromArray(p.position);model.camera.lookAt(...p.target);if(model.camera.fov!==p.fov){model.camera.fov=p.fov;model.camera.updateProjectionMatrix()}rides?.update(state,'walk',elapsed,true,null,{quality:governor.tier});}
        state.metroTime=elapsed+metroClockOffset;model.drone.visible=false;model.update(state,elapsed,model.camera);
        airfields?.update(state);harvestTrunk?.update(state);sylvanRoad?.update(state);sylvanTown?.update(state,elapsed,{quality:governor.tier,heightAboveGround:state.y-localFloor(state.x,state.z)});westCorridor?.update(state);westMarket?.update(state,elapsed);ridgeGreen?.update(state,elapsed,{quality:governor.tier,heightAboveGround:state.y-localFloor(state.x,state.z)});eastVillage?.update(state,elapsed,{quality:governor.tier,heightAboveGround:state.y-localFloor(state.x,state.z)});eastWorkyard?.update(state,elapsed,{quality:governor.tier,heightAboveGround:state.y-localFloor(state.x,state.z)});eastReach?.update(state);countryCorridor?.update(state);sandstoneDistricts?.update(state);caravanQuarter?.update(state);continent?.update(state,{frameToken:now});capitalArchitecture?.update(state,model.camera,{heightAboveGround:state.y-localFloor(state.x,state.z)});capitalRoadside?.update(state);cedarFrontages?.update(state);regionalFeatures?.update(state);regionalHotel?.update(state);sunsetPort?.update(state,elapsed);sunsetCity?.update(state,model.camera,{quality:governor.tier});cedarCivic?.update(state);harvestTown?.update(state);woodlandHamlets?.update(state,elapsed);regionalGrass?.update(state,elapsed,{heightAboveGround:state.y-localFloor(state.x,state.z)});regionalTraffic?.update(state,elapsed,{quality:governor.tier,heightAboveGround:state.y-localFloor(state.x,state.z)});
        regionalShuttle.update(clock,state);if(ride.aboard)transitArtwork(now);renderFrame(model.scene,model.camera);
        if(now-lastAmbient>100||lastAmbientMode!=='metro'){lastAmbient=now;lastAmbientMode='metro';audio?.motor(0,false);audio?.ambient({train:ride.aboard?1:.25})}
        textIfChanged(q('[data-train-status]'),ride.aboard?(ride.exitRequested?'Exit requested · next safe platform':((ride.throughKind?'Direct national through':'Regional shuttle')+' → '+ride.to.name+' · '+Math.max(0,Math.ceil(ride.arriveAt-clock))+'s')):('Waiting at '+ride.from.name+' · '+Math.ceil(ride.boardAt-clock)+'s'+(ride.throughKind?' · '+Math.max(0,(ride.boardAt-clock)/1200).toFixed(2)+' game days (actual schedule)':'')));
        if(ride.aboard&&(journey.stage==='arrived'||ride.exitRequested&&journey.train?.dwell&&journey.train.door>=.2)){
          const exitOpts={floorAt:pedestrianFloor,clear:q=>{walkBuildings.sync(model?.colliders||emptyBounds);return pedestrianClear(q,[...walkBuildings.near(q.x,q.z,4),...walkProps.near(q.x,q.z,4),...regionSolids(q,4),...(model?.cityLife.pedestrianObstacles?.(q)||[])]);}};
          const p=ride.throughKind?regionalShuttle.coordinatedThroughReview?.disembark(ride,journey,{...exitOpts,requested:journey.stage!=='arrived'}):journey.stage==='arrived'?regionalDisembarkPoint(ride,journey,exitOpts):requestedRegionalExit(ride,journey,exitOpts);
          if(p)finishMetroAt(p);
          else if(!ride.blockedNotice){ride.blockedNotice=true;toast('Platform unavailable · waiting for a safe exit.');}
        }else if(ride?.aboard&&(ride.throughKind?regionalShuttle.coordinatedThroughReview?.retryArrival(ride,clock):retryRegionalArrival(ride,clock))){ride.blockedNotice=false;toast('Remain aboard · retry at the same station on this train’s next scheduled stop.');}
        raf=requestAnimationFrame(frame);return
      }

      if(phase==='metro'&&ride){
        ambientDust?.clear();outdoorMotion.clear();const clock=elapsed+metroClockOffset,journey=metroJourneyPose(ride,clock);
        if(!ride.aboard&&journey.atOriginDoors){ride.aboard=true;q('.metro-window').classList.remove('station-wait');q('[data-train-fastwait]').hidden=true;q('[data-train-arrive]').hidden=true;scenicMetroView=createScenicTransitView(q('.metro-window'),{outside:true});scenicMetroView?.reset();syncAlightControl();toast('Train doors open · board at '+ride.from.name)}
        if(ride.aboard){const t=journey.train,p=transitExterior(scenicMetroPose({track:ride.track,train:t,lookAngle:scenicMetroView?.step(dt)}),t);state.x=t.x;state.z=t.z;state.y=t.y;state.walking=false;model.camera.position.fromArray(p.position);model.camera.lookAt(...p.target);if(model.camera.fov!==p.fov){model.camera.fov=p.fov;model.camera.updateProjectionMatrix()}rides?.update(state,'walk',elapsed,true,null,{quality:governor.tier});}
        state.metroTime=clock;model.drone.visible=false;model.update(state,elapsed,model.camera);if(ride.aboard)transitArtwork(now);renderFrame(model.scene,model.camera);
        if(now-lastAmbient>100||lastAmbientMode!=='metro'){lastAmbient=now;lastAmbientMode='metro';audio?.motor(0,false);audio?.ambient({train:ride.aboard?1:.25})}
        const status=ride.aboard?(ride.exitRequested?'Exit requested · next safe platform':((journey.train.open?'Station '+journey.station.name:Math.round(journey.train.velocity*3.6)+' km/h · elevated line')+' → '+ride.to.name+' · '+Math.ceil(journey.remainingSeconds)+'s')):('Waiting at '+ride.from.name+' · '+Math.ceil(journey.waitSeconds)+'s');
        if(q('[data-train-status]').textContent!==status)q('[data-train-status]').textContent=status;
        if(ride.aboard&&(journey.atDestinationDoors||ride.exitRequested&&journey.train.open&&journey.station?.side===ride.track.direction)){
          if(!arrive(journey,!journey.atDestinationDoors)&&ride&&!ride.blockedNotice){ride.blockedNotice=true;toast('Platform temporarily occupied · remain on the train until there is a safe exit.')}
        }
        else if(ride?.aboard&&!journey.train.open&&clock>ride.arriveAt){ride.arriveAt+=ride.period;ride.blockedNotice=false;}
        raf=requestAnimationFrame(frame);return}

      if((danceVenue==='cedar'||danceVenue==='harvest')&&danceRound)updateDance(now);
      if(phase!=='flying'||!controlsActive())simulationClock.reset();
      if(continent&&regional(state.x,state.z)){airfields?.update(state);harvestTrunk?.update(state);sylvanRoad?.update(state);sylvanTown?.update(state,elapsed,{quality:governor.tier,heightAboveGround:state.y-localFloor(state.x,state.z)});westCorridor?.update(state);westMarket?.update(state,elapsed);ridgeGreen?.update(state,elapsed,{quality:governor.tier,heightAboveGround:state.y-localFloor(state.x,state.z)});eastVillage?.update(state,elapsed,{quality:governor.tier,heightAboveGround:state.y-localFloor(state.x,state.z)});eastWorkyard?.update(state,elapsed,{quality:governor.tier,heightAboveGround:state.y-localFloor(state.x,state.z)});eastReach?.update(state);countryCorridor?.update(state);sandstoneDistricts?.update(state);caravanQuarter?.update(state);continent.prepare(state,{frameToken:now});if(sunsetPort?.stats.loaded)sunsetCity?.prepare(state,model.camera,{quality:governor.tier});capitalArchitecture?.prepare(state,model.camera,{heightAboveGround:state.y-localFloor(state.x,state.z)});capitalRoadside?.prepare(state);cedarFrontages?.prepare(state);cedarCivic?.update(state);harvestTown?.update(state);woodlandHamlets?.update(state,elapsed);}
      if(phase==='autofly'&&travel){travel.elapsed+=dt;const p=travelPose(travel.from,travel.to,travel.elapsed/FAST_TRAVEL_SECONDS,travel.clearance);if(Math.hypot(p.x-state.x,p.z-state.z)>35)firstFrame=true;Object.assign(state,p);if(continent&&(travel.to.regional||regional(state.x,state.z)))state.y=Math.max(state.y,localFloor(state.x,state.z)+3);state.vx=state.vz=0;if(travel.elapsed>=FAST_TRAVEL_SECONDS)finishTravel()} else if(phase==='flying'&&controlsActive()){
        const fixedSteps=simulationClock.consume(rawDt),boatSwipe=rideMode==='boat'?swipeYaw:0;for(let substep=0;substep<fixedSteps;substep++){const dt=SIMULATION_STEP;
        const old={x:state.x,y:state.y,z:state.z};
        const left=keys.has('a')||keys.has('arrowleft'),right=keys.has('d')||keys.has('arrowright'),up=keys.has('w')||keys.has('arrowup'),down=keys.has('s')||keys.has('arrowdown');
        const manual=left||right||up||down;
        if(automatic && distanceToPad(state,automatic)<1.1){automatic=null;mouse={x:0,z:0};state.vx=state.vz=0;}
        const route=automatic?routeInput(state,automatic):null;
        if(rideMode==='walk'){tickBodyAction(state,elapsed,manual||Math.hypot(touch.x,touch.z)>.08||Math.abs(swipeYaw)>.001);if(!state.bodyAction||state.bodyAction.kind==='jump')advanceWalk(state,{forward:manual?Number(up)-Number(down):-touch.z,strafe:manual?0:touch.x,turn:Number(left)-Number(right),swipeYaw,sprint:(keys.has('shift')||sprintPointers.size>0||mobile&&autoTouchRun)&&life.canSprint()},dt,walkObstacles(.5+dt*Math.max(4.5,Math.hypot(state.vx,state.vz))),pedestrianFloor,regional(state.x,state.z)?null:physics);else {state.vx=state.vz=0;}}
        else if(rideMode==='swim'&&swimNav){
          swimNav.step(state,{forward:manual?Number(up)-Number(down):-touch.z,strafe:manual?0:touch.x,turn:Number(left)-Number(right),swipeYaw,vertical:Number(keys.has('e'))-Number(keys.has('q'))+heightButton,boost:keys.has('shift')||swimRegion&&mobile&&Math.hypot(touch.x,touch.z)>.85},dt);if(waterDomain)swimRegion=waterDomain.ownerAt(state.x,state.z)==='regional-water';
        }
        else if(rideMode==='boat'&&marine){
          const throttle=up||down?Number(up)-Number(down):-touch.z,turn=left||right?Number(left)-Number(right):-touch.x;
          const before=state.blocked;marine.advance(state,{throttle,turn:clamp(turn+boatSwipe*4,-1,1)},dt,elapsed);
          if(state.blocked&&state.blocked!==before)toast(({overhead:'Low bridge · turn around in clear water.',land:'Shoreline · keep to open water.',shoal:'Shallow water · slow and turn away.',solid:'Pontoon or support · clear the obstacle.',boundary:'End of coastal exploration area.'}[state.blocked]||'Boat path blocked.'));
        }
        else if(route){state.yaw=smoothAngle(state.yaw,headingToward(state,automatic),1-Math.exp(-4*dt));advance(state,route,dt,flightLimits())}
        else if(rideMode==='drone'&&cruiseTarget){
          const c=cruiseCommand(state,cruiseTarget,{floorAt:localFloor,bounds:flightLimits()});
          if(c.valid&&!c.arrived){state.yaw=smoothAngle(state.yaw,c.yaw,1-Math.exp(-4*dt));advance(state,c.input,dt,flightLimits());}
          else{const name=cruiseTarget.target.name;cruiseTarget=null;state.vx=state.vz=0;state.height=state.y;toast(c.arrived?'Cruise arrived above '+name+' · take control':'Cruise stopped · take control');}
        }
        else if(rideMode==='drone')advance(state,{forward:manual?Number(up)-Number(down):-touch.z,strafe:manual?0:touch.x,turn:Number(left)-Number(right),swipeYaw,height:Number(keys.has('e'))-Number(keys.has('q'))+heightButton,speed:flightSpeed(keys.has('shift')),climbRate:regional(state.x,state.z)?Math.max(4,Math.min(45,4+(state.y-localFloor(state.x,state.z))*.08)):4},dt,flightLimits());
        // Positive yaw turns LEFT in the world coordinate system. The
        // physical joystick's positive screen X is RIGHT; invert it for steering,
        // never apply a sideways translation to a vehicle.
        else if(phase4Mode==='street'&&streetRace){streetRace.step(dt,{forward:up||down?Number(up)-Number(down):-touch.z,strafe:0,turn:left||right?Number(left)-Number(right):-touch.x,swipeYaw,boost:boostActive()});if(streetRace.player)Object.assign(state,streetRace.player);state.externalTraffic=streetRace.externalTraffic()}
        else advanceGroundRide(state,{forward:up||down?Number(up)-Number(down):-touch.z,strafe:0,turn:left||right?Number(left)-Number(right):-touch.x,swipeYaw,boost:boostActive()},dt,{mode:rideMode,freeRoamHighSpeed:!phase4Mode,physics:regional(state.x,state.z)?null:physics,weather:q('[data-weather]').value,surfaceAt:groundRideSurface,nearestRoad:p=>regionalRoadAt(p.x,p.z)?regionalNearestRoad(p,!phase4Mode):closestRoad({...p,levelAware:true}),staticBoxes:nearbyRideBoxes(state).filter(b=>b.kind!=='regional vehicle'),traffic:[...(model.cityLife.trafficNear?.(state)||[]),...(regionalTraffic?.trafficNear(state)||[]),...phase4Traffic()],now:elapsed,onRule:rideRule,signalAllows:rideSignalAllows,onImpact:event=>{if(event.other&&!regionalTraffic?.impactTraffic(event.other.id,event.npcSide,event.impact))model.cityLife.impactTraffic?.(event.other.id,event.npcSide,event.impact);const p=event.player,normal=event.normal||{x:-Math.sin(state.yaw+Math.PI),y:0,z:-Math.cos(state.yaw+Math.PI)};audio?.effect('impact',{speed:event.impact,surface:event.other?'vehicle':'building'});if(p)impactParticles?.emit({x:p.x-normal.x*.95,y:p.y+.65,z:p.z-normal.z*.95,normal,speed:event.impact,surface:event.other?'vehicle':'building',floorY:p.y});toast(event.other?'Vehicle collision · both cars visibly damaged':'Impact · bodywork damaged');}});
        if(rideMode==='walk')life.tick(dt,{mode:'walk',active:true,moving:Math.hypot(state.x-old.x,state.z-old.z)>.005,sprinting:(keys.has('shift')||sprintPointers.size>0||mobile&&autoTouchRun)&&life.canSprint()});if(phase4Mode==='arcade')stepArcade(dt);swipeYaw=0;if(rideMode==='drone'){const safe=worldTerrain()?.placeFlight(state);if(safe)Object.assign(state,safe);const solids=[...staticQuery().movement(old,state,.49),...regionSolids(state,Math.max(12,Math.hypot(state.x-old.x,state.z-old.z)+2)),...(model?.cityLife?.pedestrianObstacles?.(state)||[])];continuousDroneMove(state,old,solids,regional(state.x,state.z)?null:physics);resolveMovement(state,old,solids,.49);}}
      } else if(phase==='sweeping'){sweepElapsed+=dt;if(sweepElapsed>=5)endSweep()} else if(transition&&['landing','takingoff'].includes(phase)&&transition.revision===player.snapshot().revision){
        if(phase==='landing'&&transition.landingTarget&&!landingStillClear(transition.landingTarget)){
          const target=transition.landingTarget;applyPlayer(PA.ABORT_LANDING);transition={revision:player.snapshot().revision,elapsed:0,duration:1.1,from:{...state},to:{x:state.x,z:state.z,y:Math.max(state.y+2.6,target.takeoffY)}};freeLanding=null;landedPad=null;toast('Landing aborted · path no longer clear');
        }
        transition.elapsed+=dt;let t=clamp(transition.elapsed/transition.duration,0,1);const ease=t*t*(3-2*t);
        const lateral=phase==='landing'&&Math.hypot(transition.to.x-transition.from.x,transition.to.z-transition.from.z)>.05;const smoothStep=v=>v*v*(3-2*v);const moveEase=lateral?smoothStep(clamp(t/.35,0,1)):ease,dropEase=lateral?smoothStep(clamp((t-.35)/.65,0,1)):ease;
        for(const k of ['x','y','z'])state[k]=T.MathUtils.lerp(transition.from[k],transition.to[k],k==='y'?dropEase:moveEase);
        state.vx=state.vz=0;state.roll*=.90;state.pitch*=.90;
        if(t===1){const expectedRevision=transition.revision;transition=null;if(phase==='landing'){if(freeLanding)finishFreeLanding(expectedRevision);else openPanel(expectedRevision);}else if(!swept){verifiedPlayer(PA.FINISH_TAKEOFF,{intro:true,expectedRevision});sweepElapsed=0;q('.flight-hud').hidden=true;q('.sweep-label').hidden=false;}else{verifiedPlayer(PA.FINISH_TAKEOFF,{intro:false,expectedRevision});state.height=state.y;maybeLaunchHub();}}
      }
      if(phase==='flying'){const zd=nearestPad(state,available());if(!zoneSeen.has(zd.id)&&distanceToPad(state,zd)<61&&(!race||race.done)&&(!delivery||delivery.done)&&rideMode==='drone'&&controlsActive()&&!zoneIntro)startZoneIntro(zd);if(controlsActive()&&rideMode==='drone'&&race&&!race.done){raceStep(race,state,now,progress);if(race.done){completeGameMission('race',{race,progress});persist();toast('Race finished: '+race.seconds.toFixed(1)+' s · '+gameScore(progress).points+' total pts');audio?.effect('arrival')}}if(controlsActive()&&rideMode==='drone'&&deliveryStep(delivery,state,progress)){completeGameMission('delivery',{delivery,progress});persist();toast('Delivered: '+delivery.item.name+' · +50 pts');audio?.effect('arrival')}const secret=secretsNear(state,progress);if(secret){persist();toast('Secret discovered: '+secret.id)}updateGameHud(now)}gameScene?.update(state,race,delivery,progress,elapsed);impactParticles?.update(dt);refreshPhase4(now);
      const speed=Math.hypot(state.vx,state.vz);
      const hovering=phase==='flying'?Math.sin(elapsed*3.4)*.075:0;
      model.drone.position.set(state.x,['landing','landed','takingoff'].includes(phase)?state.y+hovering:Math.max(.62,state.y+hovering),state.z);
      model.drone.rotation.set(state.pitch,state.yaw||0,state.roll);
      const spin=phase==='landed'?2:phase==='landing'?9:34+speed*2.3;
      model.rotors.forEach((r,i)=>r.rotation.y+=dt*spin*(i%2?-1:1));
      if(lookDrag&&!lookDrag.touch)lookYaw+=lookEdge*dt*1.5;else if(!lookDrag){lookYaw*=Math.exp(-5*dt);lookPitch*=Math.exp(-5*dt)}
      const pose=phase==='sweeping'?sweepPose(state,sweepElapsed):rideMode==='walk'?walkCameraPose(state,cameraMode,lookYaw,lookPitch):rideMode!=='drone'?groundRideCameraPose(state,rideMode,cameraMode,lookYaw,lookPitch,speed):cameraPose(state,cameraMode,lookYaw,lookPitch);
      if(progress.cameramotion&&phase==='flying'&&controlsActive()&&rideMode!=='walk'&&cameraMode!==2){const amount=Math.min(.055,speed*.0035);pose.target[1]+=Math.sin(elapsed*8)*amount;pose.target[0]+=Math.sin(elapsed*5.7)*amount*.5}
      if(continent&&Math.hypot(cameraPosition.x-state.x,cameraPosition.z-state.z)>60&&phase!=='sweeping')firstFrame=true;const smooth=cameraSmoothing(dt,{firstFrame,transitioning:elapsed<cameraTransitionUntil,highwaySpeed:GROUND_RIDES.has(rideMode)&&!phase4Mode?state.groundSpeed:0}),follow=phase!=='sweeping';
      const previousEye=firstFrame?null:cameraPosition.toArray();
      const groundCamera=(GROUND_RIDES.has(rideMode)||rideMode==='walk'),roadLayers=model.cityLife.roadSurface?.sampleLayers;
      // The drone can also hover over a raised highway, under a bridge, or
      // beside a ramp. Use only road top layers below its actual flight centre;
      // never pull a legitimately under-deck camera up through an overhead slab.
      const droneBase=rideMode==='drone'?cameraFloor(state.x,state.z):NaN,droneNearRoad=rideMode==='drone'&&state.y<=droneBase+18;
      const useRoadFloor=(groundCamera||droneNearRoad)&&roadLayers,authoredWalk=groundCamera&&(marine||model.villa||model.forestCabin||model.walkSurface),gradeMemo=useRoadFloor||authoredWalk?new Map():null;
      const belowGarage=groundCamera&&model.villa?.garage?.below(state);
      const followFloor=gradeMemo?(x,z)=>{const k=x+':'+z;if(gradeMemo.has(k))return gradeMemo.get(k);let y=cameraFloor(x,z);
       const civicFloor=cedarCivic?.floorAt(x,z,{priorY:state.y});if(civicFloor){gradeMemo.set(k,civicFloor.y);return civicFloor.y;}const rail=regionalShuttle?.walkSurface(x,z,{priorY:state.y});if(rail){gradeMemo.set(k,rail.y);return rail.y;}if(belowGarage){const g=model.villa.garage.cameraFloor(x,z);if(Number.isFinite(g)){gradeMemo.set(k,g);return g}}
       if(useRoadFloor)y=cameraRoadFloor(y,roadLayers(x,z,true),state.y,groundCamera?.45:-.12);
       // The mansion terrace, stair landings and private pier are measured
       // walkable surfaces, not necessarily members of the road index.
       if(authoredWalk){const opts={priorY:state.y},q=marine?.walkSurface(x,z,opts)??model.villa?.walkSurface(x,z,opts)??model.forestCabin?.walkSurface(x,z,opts)??model.walkSurface?.(x,z,opts);if(q&&Number.isFinite(q.y)&&q.y<=state.y+.43)y=Math.max(y,q.y)}
       gradeMemo.set(k,y);return y}:cameraFloor;
      const cameraBoxes=follow&&rideMode!=='swim'?[...staticQuery().camera(state,pose.position,previousEye,4.6),...visualCameraBoxes(state,pose.position,previousEye),...regionSolids(state,24),...(model.cityLife.movingObstacles?.(state)||[])]:[];
      const protectedPose=rideMode==='swim'?{position:[state.x,state.y,state.z],target:[state.x-Math.sin(state.yaw+lookYaw)*4,state.y-lookPitch*4,state.z-Math.cos(state.yaw+lookYaw)*4],hideOwn:true}:follow?protectFlightCamera({state,wanted:pose.position,target:pose.target,boxes:cameraBoxes,floorAt:followFloor,allowBelowGround:!!belowGarage,mode:rideMode,firstPerson:cameraMode===2,manualLook:Math.abs(lookPitch)>.02,transitioning:!firstFrame&&elapsed<cameraTransitionUntil,previous:previousEye,previousTarget:firstFrame?null:cameraTarget.toArray(),smooth}):null;
      if(protectedPose){cameraPosition.fromArray(protectedPose.position);cameraTarget.fromArray(protectedPose.target)}
      else{cameraPosition.lerp(new T.Vector3(...pose.position),smooth);cameraPosition.fromArray(protectCinematicEye(cameraPosition.toArray(),staticQuery().near(cameraPosition.x,cameraPosition.z,.4),cameraFloor));cameraTarget.lerp(new T.Vector3(...pose.target),smooth)}
      const cameraTransitioning=firstFrame||elapsed<cameraTransitionUntil;
      model.drone.visible=rideMode==='drone'&&(phase==='sweeping'||(!protectedPose?.hideOwn&&cameraMode!==2));firstFrame=false;
      model.camera.position.copy(cameraPosition);model.camera.lookAt(cameraTarget);const portrait=lastViewportH>lastViewportW,wantedFov=cameraFov(rideMode,cameraMode,{portrait,speed});
      const agl=state.y-droneBase,eligibleAerial=phase==='flying'&&rideMode==='drone'&&cameraMode===0&&!cameraTransitioning&&!protectedPose?.hideOwn&&agl>=(model.camera.near===HIGH_AERIAL_NEAR?AERIAL_DEPTH_EXIT:AERIAL_DEPTH_ENTER);
      const near=eligibleAerial?aerialDepthNear({previous:model.camera.near,phase,mode:rideMode,cameraMode,transitioning:cameraTransitioning,pose:protectedPose,player:[state.x,state.y,state.z],
        agl,cameraAGL:cameraPosition.y-cameraFloor(cameraPosition.x,cameraPosition.z),fov:Math.max(model.camera.fov,wantedFov),aspect:model.camera.aspect,boxes:cameraBoxes}):DEFAULT_NEAR;
      const nextFov=model.camera.fov+(wantedFov-model.camera.fov)*(1-Math.exp(-3*dt));let projectionChanged=false;
      if(Math.abs(nextFov-model.camera.fov)>.05){model.camera.fov=nextFov;projectionChanged=true;}
      if(model.camera.near!==near){model.camera.near=near;projectionChanged=true;}
      if(projectionChanged)model.camera.updateProjectionMatrix();
      state.walking=rideMode==='walk';state.rideMode=rideMode;state.metroTime=elapsed+metroClockOffset;model.setStars(stars(progress));model.update(state,elapsed,model.camera);if(continent){airfields?.update(state);harvestTrunk?.update(state);sylvanRoad?.update(state);sylvanTown?.update(state,elapsed,{quality:governor.tier,heightAboveGround:state.y-localFloor(state.x,state.z)});westCorridor?.update(state);westMarket?.update(state,elapsed);ridgeGreen?.update(state,elapsed,{quality:governor.tier,heightAboveGround:state.y-localFloor(state.x,state.z)});eastVillage?.update(state,elapsed,{quality:governor.tier,heightAboveGround:state.y-localFloor(state.x,state.z)});eastWorkyard?.update(state,elapsed,{quality:governor.tier,heightAboveGround:state.y-localFloor(state.x,state.z)});eastReach?.update(state);countryCorridor?.update(state);sandstoneDistricts?.update(state);caravanQuarter?.update(state);continent.update(state,{frameToken:now});capitalArchitecture?.update(state,model.camera,{heightAboveGround:state.y-localFloor(state.x,state.z)});capitalRoadside?.update(state);cedarFrontages?.update(state);if(continent.foliageMaterial)model.bindRegionalFoliage?.(continent.foliageMaterial);regionalFeatures?.update(state);regionalHotel?.update(state);sunsetPort?.update(state,elapsed);sunsetCity?.update(state,model.camera,{quality:governor.tier});cedarCivic?.update(state);cedarCivic?.updateDance(state,elapsed,danceVenue==='cedar'?danceFrame:null,matchMedia('(prefers-reduced-motion: reduce)').matches);harvestTown?.update(state);harvestTown?.updateDance(state,elapsed,danceVenue==='harvest'?danceFrame:null,matchMedia('(prefers-reduced-motion: reduce)').matches);woodlandHamlets?.update(state,elapsed);regionalGrass?.update(state,elapsed,{heightAboveGround:state.y-localFloor(state.x,state.z)});continentLife?.update(state,elapsed,{quality:governor.tier,heightAboveGround:state.y-localFloor(state.x,state.z)});regionalResidents?.update(state,elapsed,{quality:governor.tier,heightAboveGround:woodlandHamlets?.residentPriority(state)?100:state.y-localFloor(state.x,state.z)});regionalTraffic?.update(state,elapsed,{quality:governor.tier,heightAboveGround:state.y-localFloor(state.x,state.z)});if(model.distantVista?.mesh)model.distantVista.mesh.visible=insideCity(state.x,state.z)&&Math.abs(state.x)<280&&state.z>-545;}marine?.update(state,rideMode,elapsed,dt,model.camera,governor.tier,cameraMode===2||!!protectedPose?.hideOwn);const lamps=vehicleControls.lamps(performance.now()),signedThrottle=(keys.has('w')||keys.has('arrowup')?1:0)-(keys.has('s')||keys.has('arrowdown')?1:0)||-touch.z,braking=Math.abs(state.groundSpeed||0)>.12&&signedThrottle*(state.groundSpeed||0)<0;
      rides?.update(state,rideMode,elapsed,cameraMode===2||!!protectedPose?.hideOwn,marine?.driverSlot,{time:sceneTime(),weather:q('[data-weather]').value,quality:governor.tier,brake:braking,indicator:['left','right'].includes(lamps.signal)?lamps.signal:null,hazard:lamps.hazard});outdoorMotion.update(model.camera.position,controlsActive()&&!document.hidden,now);ambientDust?.update(state,elapsed,dt,{mode:rideMode,weather:q('[data-weather]').value});
      swimVisuals?.update(state,elapsed,governor.tier);renderFrame(model.scene,model.camera);
      if(debugEnabled&&now-lastDebug>=750){lastDebug=now;const ri=renderer.info,heap=performance.memory?.usedJSHeapSize;const stats=[governor.fps==null?'FPS measuring':governor.fps+' FPS',governor.tier.toUpperCase(),ri?.render?ri.render.calls+' draws · '+ri.render.triangles+' tris':'Render stats unavailable','XYZ '+[state.x,state.y,state.z].map(v=>Number(v).toFixed(1)).join(' / '),continent?'World streaming active':'City only',sandstoneDistricts?.stats.active?'Sandstone neighborhoods '+sandstoneDistricts.stats.buildings+' frontages':'',countryCorridor?'Country road '+countryCorridor.stats.activeChunks+' / '+countryCorridor.stats.chunks+' chunks':'',eastReach?'East Reach '+eastReach.stats.activeChunks+' / '+eastReach.stats.chunks+' chunks':'',sylvanRoad?'Sylvan westbank road '+sylvanRoad.stats.activeChunks+' / '+sylvanRoad.stats.chunks+' · bridge '+sylvanRoad.stats.activeBridgeChunks+' chunks':'',westCorridor?'West approach '+westCorridor.stats.activeChunks+' / '+westCorridor.stats.chunks+' chunks':'',westMarket?'West Ridge '+westMarket.stats.detailedHomes+' buildings / '+westMarket.stats.residents+' residents':'',eastVillage?'East Reach village '+eastVillage.stats.detailedHomes+' buildings / '+eastVillage.stats.residents+' residents':'',capitalArchitecture?'Capital region '+capitalArchitecture.stats.buildings+' buildings / '+capitalArchitecture.stats.detail+' detailed / '+capitalArchitecture.stats.proxy+' proxies':'',regionalTraffic?.stats?.active?'Regional traffic '+regionalTraffic.stats.active+' / '+regionalTraffic.stats.routes+' surveyed directions':'',regionalResidents?.stats?.residents?'Regional residents '+regionalResidents.stats.residents:'',woodlandHamlets?.stats.loaded?'Woodland villages '+woodlandHamlets.stats.houses+' buildings · '+woodlandHamlets.stats.residents+' residents':'',winterSurface?.stats?.active?'Snow active':'',model.visualState?.()?.photographicSky?'HDRI sky photo active':model.visualState?.()?.hdr?'HDR environment active':'Analytic sky',planar?.stats.passes?'Mirror '+planar.stats.passes+' captures':'Mirror off',model.atmosphere?.stats.transmission?'Leaf light active':'Leaf light off',boostBlur?.enabled?'Speed blur active':'Speed blur off',Number.isFinite(heap)?Math.round(heap/1048576)+' MiB JS heap (estimate)':'JS heap unavailable'];q('[data-air-debug]').textContent=stats.join(' · ')}
      syncControlHud();
      if(now-lastAmbient>100||lastAmbientMode!=='outdoor'){lastAmbient=now;lastAmbientMode='outdoor';audio?.motor(speed,!['walk','swim'].includes(rideMode)&&phase!=='landed'&&phase!=='loading',rideMode);if(rideMode==='walk'&&controlsActive()&&!state.walkAir&&speed>.12)audio?.step?.(speed,pedestrianFloor(state.x,state.z,{priorY:state.y})?.kind||'ground');const district=nearestPad(state,[...DISTRICTS,CONTACT]);const near=Math.max(0,1-distanceToPad(state,district)/80);audio?.ambient({water:district.id==='beauty'?near:.25,traffic:near*.7,train:near*.32,dogs:near*.6,club:district.id==='drinks'?near:0,rain:q('[data-weather]').value==='rain'?1:0})}
      if(now-lastHud>(mobile?130:85)){
        lastHud=now;if(now-lastStream>500){lastStream=now;prioritizeCampusArt(artwork,state,model.campus,model.campusSite);if(model.villa?.interiorArtIds?.length&&distanceToPad(state,model.villa.site)<60)artwork?.prioritize(model.villa.interiorArtIds,{front:true});artwork?.near(state,automatic||selected)}
        textIfChanged(q('[data-alt]'),rideMode==='swim'?Math.max(0,state.waterline-state.y).toFixed(1)+' m depth':state.y.toFixed(1));textIfChanged(q('[data-core-status]'),(RIDE_LABELS[rideMode]||rideMode.toUpperCase())+' · '+Math.round(speed*3.6)+' km/h'+(state.arcadeTravelActive&&GROUND_RIDES.has(rideMode)?' · arcade boost':state.normalHighwaySpeed&&GROUND_RIDES.has(rideMode)?' · highway speed':'')+(GROUND_RIDES.has(rideMode)?' · '+(q('[data-weather]').value==='snow'?'snow':state.groundMaterial||state.groundKind||'road'):cruiseTarget?' · Cruise':' · '+gameScore(progress).points+' pts'));textIfChanged(q('[data-stars]'),'Creative stars '+stars(progress)+'/5');const item=projects[Math.floor(elapsed/7)%projects.length];textIfChanged(q('[data-news]'),'WORK IN THE CITY / '+item.name+' · '+item.role);const zone=nearestPad(state,[LAUNCH,...DISTRICTS,CONTACT]);textIfChanged(q('[data-zone]'),rideMode==='swim'?(swimRegion?regionalSwimLabel(state):state.waterKind==='sea'?'Coastal water':state.waterKind==='river'?'River':'Lake')+(state.y<state.waterline-.06?' / underwater':' / surface'):regional(state.x,state.z)?(sunsetCity?.loaded&&sunsetCity.reserve(state.x,state.z)?'Sunset Harbour Town':sunsetPort?.stats.loaded&&sunsetPort.reserve(state.x,state.z)?'Sunset Cargo Harbour':apexExpressway?.roadNear(state.x,state.z,10)?'Apex Expressway':Math.hypot(state.x-CORAL_HOTEL.x,state.z-CORAL_HOTEL.z)<65&&regionalHotel?.stats.loaded?'Coral Haven Retreat':cedarRoad?.zoneAt(state.x,state.z)?.name||woodlandHamlets?.zoneAt(state)?.name|| (harvestTown?.developmentNear?.(state.x,state.z)?(harvestTown.neighbourhoodDestination&&state.z<harvestTown.neighbourhoodDestination.z+75?harvestTown.neighbourhoodDestination.name:harvestTown.destination?.name):null)||(westMarket?.developmentNear(state.x,state.z)?WEST_MARKET_CENTRE.name:null)||ridgeGreen?.zoneAt(state.x,state.z)?.name||(harvestTrunk?.roadNear(state.x,state.z,12)?'Sylvan–Harvest continental trunk':sylvanRoad?.roadNear(state.x,state.z,12)?(Math.abs(state.z+8020)<9&&state.x<=-23900&&state.x>=-28700?'Sylvan River Viaduct':'Sylvan westbank regional road'):null)||(westCorridor?.roadNear(state.x,state.z,10)?'Western regional road':null)||sylvanTown?.zoneAt(state.x,state.z)?.name||eastWorkyard?.zoneAt(state.x,state.z)?.name||eastVillage?.zoneAt(state.x,state.z)?.name||(eastReach?.roadNear(state.x,state.z,10)?Math.hypot(state.x-EAST_REACH_SITE.x,state.z-EAST_REACH_SITE.z)<100?'East Reach service junction':'Sandstone–East Reach Highway':null)||caravanQuarter?.zoneAt(state)?.name||(sandstoneDistricts?.zoneAt(state)?.name)|| (countryCorridor?.roadNear(state.x,state.z,10)?'Cedar–Sandstone Highway':null)||capitalExpansion?.zoneAt(state.x,state.z)?.name|| (highway?.roadNear(state.x,state.z,15)?'Northern Connector':(inHarvestVillage(state.x,state.z)?'Harvest Village':regionalFallbackZone(state.x,state.z,{terrain:worldTerrain(),geography:capitalBayGeography}))||'Continental wilderness')):rideMode==='boat'?(state.waterKind==='sea'?(Math.hypot(state.x-marine.layout.boat.x,state.z-marine.layout.boat.z)<25?'West Marina':model?.villa&&Math.hypot(state.x-model.villa.berth.boat.x,state.z-model.villa.berth.boat.z)<25?'Coastal Mansion':'Coastal waters'):'Lower river / estuary'):model?.villa?.garage?.below(state)?'Coastal Mansion / B1 parking':marineGuide&&Math.hypot(state.x-marine.layout.shore.x,state.z-marine.layout.shore.z)<20?'West Marina':model?.villa&&Math.hypot(Math.max(model.villa.site.bounds.minX-state.x,0,state.x-model.villa.site.bounds.maxX),Math.max(model.villa.site.bounds.minZ-state.z,0,state.z-model.villa.site.bounds.maxZ))<8?'Coastal Mansion':state.z<-273?'Mountain Lake / Forest':inAvenueFootprint(state.x,state.z)?AVENUE.name:distanceToPad(state,zone)<80?zone.name:'Highway');
        const near=nearestPad(state,available());const boatTarget=rideMode==='boat'?marine.berths.reduce((a,b)=>distanceToPad(state,a.boat)<distanceToPad(state,b.boat)?a:b):null;const dest=boatTarget?{...boatTarget.boat,name:boatTarget.name}:marineGuide?marine.layout.shore:automatic||selected;
        textIfChanged(q('[data-dest]'),'To '+dest.name);{const d=distanceToPad(state,dest);textIfChanged(q('[data-dist]'),formatMapDistance(d));}
        textIfChanged(q('[data-route]'),travel?(travel.to.id==='marina'?'Flying to shore':'Skip / arrive'):rideMode==='swim'?'Surface / reach shore':rideMode==='boat'?'Return to '+dest.name:marineGuide?'Fly to Marina':'Fly to district');
        point(state,q('.flight-marker'));styleIfChanged(q('.flight-marker'),'transform','translate(-50%,-50%) rotate('+(-state.yaw)+'rad)');cityMap.guide(state,rideMode==='boat'?state:dest);syncMarineMap();const exploringMap=overlay.classList.contains('flight-menu-open');regionMap?.update(state,dest,exploringMap);attrIfChanged(map,'tabindex',exploringMap?'0':'-1');if(exploringMap&&regionMap){const v=regionMap.viewport.span,step=Math.round(1000*Math.log(regionMap.maxSpan/v)/Math.log(regionMap.maxSpan/regionMap.minSpan));if(Number(mapRange.value)!==step)mapRange.value=String(step);attrIfChanged(mapRange,'aria-valuetext',formatMapDistance(v)+' across');}map.querySelectorAll('.flight-map-pad').forEach(b=>classIfChanged(b,'selected-district',b.dataset.pad===selected.id));refreshContext();classIfChanged(q('.creative-ticker'),'near-landmark',distanceToPad(state,zone)<18);
        if(phase==='landed'&&freeLanding){labelLand('Take off',freeLanding.label);q('[data-land]').hidden=!q('[data-dialog]').hidden||overlay.classList.contains('flight-menu-open');if(!clearLandingColumn({...state,y:state.y+.26},freeLanding,[],movingLandingBoxes())){toast('Landing zone no longer clear · lifting off safely');takeoff()}}
        else if(phase==='flying'&&rideMode==='drone'){q('[data-land]').hidden=!controlsActive();if(!deniedHere()&&(now-lastLandingProbe>240||lastLandingProbe===0)){landingDenied=null;lastLandingProbe=now;landingPreview=checkLanding(true)}labelLand('Land',landingPreview?.label||'',!!landingPreview);}
        else {q('[data-land]').hidden=true;landingPreview=null;landingDenied=null;lastLandingProbe=0;}
      }
    }
    raf=requestAnimationFrame(frame);
    }catch(e){console.error('AIR frame failed:',e?.stack||e);error('The flight display stopped. Return to the portfolio and retry with Low graphics.');}
  }
  try{
    const rearmStartupWatchdog=()=>{clearTimeout(watchdog);watchdog=setTimeout(()=>{if(loading&&!disposed&&phase!=='error')error('Flight initialization timed out. Return to the portfolio and try again.')},14000)};
    rearmStartupWatchdog();
    const opts={canvas,antialias:!lite,alpha:false,powerPreference:lite?'low-power':'high-performance'};renderer=runtime.createRenderer?runtime.createRenderer(opts):new T.WebGLRenderer(opts);
    const vp=viewport.sync();renderer.setPixelRatio(budget.pixelRatio(vp.width,vp.height,window.devicePixelRatio||1,governor.tier));renderer.shadowMap.enabled=!lite;renderer.shadowMap.type=T.PCFSoftShadowMap;
    renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;
    const progressBar=q('progress');progressBar.max=10;progressBar.value=1;q('[data-loading]').textContent='Launch systems online';
    const nextStartupStage=async(value,label)=>{if(disposed||phase==='error')return false;progressBar.value=value;q('[data-loading]').textContent=label;rearmStartupWatchdog();return (await waitForStartupPaint(signal))&&!disposed&&phase!=='error'};
    if(!await waitForStartupPaint(signal)||disposed||phase==='error')return null;
    artwork=createArtworkStream({limit:lite?1:2,radius:mobile?125:300,size:mobile?384:512,onStatus:info=>{if(!disposed)q('[data-art-stream]').textContent='Artwork '+info.ready+'/'+info.total}});
    textures=artwork.textures;logo=artwork.logo;progressBar.value=2;q('[data-loading]').textContent='Preparing departure pad';rearmStartupWatchdog();
    // Only request the optional validated cache after entry. On slow connections,
    // skip the extra transfer and use the existing exact runtime builder.
    const net=navigator.connection;
    const cacheController=new AbortController();let cacheTimer=0;
    const cacheAllowed=typeof DecompressionStream==='function'&&!net?.saveData&&!['slow-2g','2g','3g'].includes(net?.effectiveType);
    const laneCacheRequest=cacheAllowed?Promise.race([
      fetch(laneCacheURL,{signal:cacheController.signal}).then(async r=>{if(!r.ok)return null;const bytes=new Uint8Array(await r.arrayBuffer());if(bytes[0]!==31||bytes[1]!==139)return JSON.parse(new TextDecoder().decode(bytes));return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).json()}).catch(()=>null),
      new Promise(resolve=>{cacheTimer=setTimeout(()=>{cacheController.abort();resolve(null)},2300)})
    ]).finally(()=>clearTimeout(cacheTimer)):Promise.resolve(null);
    signal.addEventListener('abort',()=>cacheController.abort(),{once:true});
    if(!await waitForStartupPaint(signal)||disposed||phase==='error')return null;
    // Build launch scene and road network first. All 15 case artwork slots are nonblocking placeholders.
    progressBar.value=3;q('[data-loading]').textContent='Assembling connected city streets and metro';rearmStartupWatchdog();
    if(!await waitForStartupPaint(signal)||disposed||phase==='error')return null;
    const laneCache=await laneCacheRequest;if(disposed||phase==='error')return null;
    model=(runtime.createScene||buildScene)(renderer,textures,logo,lite,{deferHDR:true,laneCache,campusPrototype:runtime.campusPrototype===true});if(!await nextStartupStage(4,'Capital streets ready · preparing regional roads'))return null;if(!runtime.createScene&&model.terrainProfile){const baseExtension=createContinentalProfile(model.terrainProfile,{capitalGround:model.organicTerrain?.ground,capitalGrid:model.organicTerrain?.stats.grid,geography:capitalBayGeography,sunsetPortDetail:true});highway=createContinentalHighway(model.scene,{terrain:baseExtension,groundMesh:model.organicTerrain?.ground,material:model.roadMaterial?.material||model.roadMaterial});highway.regradeForest(model);capitalExpansion=createCapitalNetwork(model.scene,{highway,material:model.roadMaterial?.material||model.roadMaterial});let extended=capitalExpansion?.profile||highway.profile;if(capitalExpansion){cedarRoad=createCedarJunction(model.scene,{base:capitalExpansion,material:model.roadMaterial?.material||model.roadMaterial});if(cedarRoad)extended=cedarRoad.profile;capitalArchitecture=createCapitalArchitecture(model.scene,{plots:[...capitalExpansion.plots,...(cedarRoad?prepareCedarArchitecturePlots(cedarRoad.plots):[])],profile:extended,tier:governor.tier});}if(cedarRoad&&capitalArchitecture)cedarFrontages=createCedarFrontages(model.scene,{cedar:cedarRoad,architecture:capitalArchitecture,tier:governor.tier});if(capitalArchitecture){capitalRoadside=createCapitalRoadsidePolish(model.scene,{expansion:capitalExpansion,architecture:capitalArchitecture,tier:governor.tier});extended.capitalGrassAllowed=(x,z)=>!capitalRoadside?.sample(x,z)&&!cedarFrontages?.sample(x,z)&&(capitalArchitecture.parkGrassAllowed?.(x,z)===true||capitalRoadside?.grassAllowed?.(x,z)===true||cedarFrontages?.grassAllowed?.(x,z)===true);if(capitalRoadside||cedarFrontages){const originalSurface=extended.surfaceAt,originalGround=extended.groundMaterialAt,originalFlight=extended.placeFlight;extended.surfaceAt=(x,z,opts={})=>{const r=highestRegionalSurface(capitalRoadside?.sample(x,z),cedarFrontages?.sample(x,z)),base=originalSurface(x,z,opts);if(r&&(!base||base.kind==='ground'||r.y>=base.y))return !Number.isFinite(opts.priorY)||Math.abs(opts.priorY-r.y)<.75?r:null;return base};extended.groundMaterialAt=(x,z)=>highestRegionalSurface(capitalRoadside?.sample(x,z),cedarFrontages?.sample(x,z))?.material??originalGround(x,z);extended.placeFlight=(p,clearance=2.6)=>{const s=originalFlight(p,clearance),r=highestRegionalSurface(capitalRoadside?.sample(p.x,p.z),cedarFrontages?.sample(p.x,p.z));if(!r)return s;const floor=r.y+clearance,y=Math.max(s.y,floor);return{...s,y,height:Math.max(s.height??s.y,floor)}};}}apexExpressway=createArcadeExpressway(model.scene,{base:extended,connector:highway,material:model.roadMaterial?.material||model.roadMaterial});if(apexExpressway)extended=apexExpressway.profile;if(!await nextStartupStage(5,'Capital highway ready · connecting regional railway'))return null;regionalShuttle=createRegionalShuttle(model.scene,{profile:extended,roadSample:(x,z)=>capitalExpansion?.sample(x,z)||highway?.sample(x,z),solidBounds:[...model.colliders,...(capitalArchitecture?.plan.colliders||[]),...(capitalRoadside?.plan.solids||[])]});if(regionalShuttle&&cedarRoad){const satellite=createSatelliteRail(model.scene,{profile:extended,roadSample:regionalRoadAt,solidBounds:[...model.colliders,...(capitalArchitecture?.plan.colliders||[]),...(capitalRoadside?.plan.solids||[]),...cedarRoad.plots.map(p=>p.bounds)],existingShuttle:regionalShuttle});if(satellite)regionalShuttle=combineRegionalShuttles(regionalShuttle,satellite);}const mountainRail=highway&&createMountainRail(model.scene,{profile:extended,roadSample:regionalRoadAt,roadSections:highway.sections,solidBounds:[...model.colliders,...(capitalArchitecture?.plan.colliders||[]),...(capitalRoadside?.plan.solids||[])]});if(mountainRail)regionalShuttle=combineRegionalShuttles(regionalShuttle,mountainRail);if(mountainRail&&regionalShuttle&&cedarRoad){const interchange=createRegionalInterchange(model.scene,{profile:extended,roadSample:regionalRoadAt,solidBounds:[...model.colliders,...(capitalArchitecture?.plan.colliders||[]),...(capitalRoadside?.plan.solids||[]),...cedarRoad.plots.map(p=>p.bounds)],existingShuttle:regionalShuttle});if(interchange)regionalShuttle=combineRegionalShuttles(regionalShuttle,interchange);}if(regionalShuttle){const oldReserved=extended.capitalDevelopmentNear;extended.capitalDevelopmentNear=(x,z,r=0)=>!!oldReserved?.(x,z,r)||regionalShuttle.reserve(x,z,r);}if(!await nextStartupStage(6,'Regional railway ready · building village links'))return null;const harvestBaseProfile=extended,harvestExisting=planRegionalFeatures(HARVEST_VILLAGE,harvestBaseProfile,{tier:'low',hasTileAt:()=>true,nearObstacles:()=>[]});harvestTown=createHarvestTown(model.scene,{profile:harvestBaseProfile,tier:governor.tier,occupied:harvestExisting?.occupied||[],roadMaterial:model.roadMaterial?.material||model.roadMaterial,physicalTileAt:(x,z)=>!!continent?.physicalTileAt(x,z)});if(harvestTown){extended={...(harvestTown.profile||harvestBaseProfile),harvestBaseProfile};const reserved=extended.capitalDevelopmentNear,roadNear=extended.continentalRoadNear;extended.capitalDevelopmentNear=(x,z,r=0)=>!!reserved?.(x,z,r)||!!harvestTown.developmentNear?.(x,z,r);extended.continentalRoadNear=(x,z,r=0)=>!!roadNear?.(x,z,r)||!!harvestTown.roadNear?.(x,z,r);}if(cedarRoad){countryCorridor=createCountryCorridor(model.scene,{base:extended,cedar:cedarRoad,material:model.roadMaterial?.material||model.roadMaterial});if(countryCorridor)extended=countryCorridor.profile;}if(countryCorridor){eastReach=createEastReachCorridor(model.scene,{base:extended,existing:countryCorridor,material:model.roadMaterial?.material||model.roadMaterial});if(eastReach)extended=eastReach.profile;}if(countryCorridor){sandstoneDistricts=createSandstoneDistricts(model.scene,{profile:extended,material:model.roadMaterial?.material||model.roadMaterial,tier:governor.tier});if(sandstoneDistricts)extended=sandstoneDistricts.profile;}woodlandHamlets=createWoodlandHamlets(model.scene,{profile:extended,tier:governor.tier,physicalTileAt:(x,z)=>!!continent?.physicalTileAt(x,z)});if(woodlandHamlets)extended=woodlandHamlets.profile;if(eastReach){eastVillage=createEastReachVillage(model.scene,{base:extended,eastReach,material:model.roadMaterial?.material||model.roadMaterial,tier:governor.tier,hasTileAt:(x,z)=>!!continent?.hasTileAt(x,z)});if(eastVillage)extended=eastVillage.profile;}westCorridor=createWestHarvestCorridor(model.scene,{base:extended,highway,material:model.roadMaterial?.material||model.roadMaterial});if(westCorridor){westMarket=createWestRidgeMarket(model.scene,{road:westCorridor,material:model.roadMaterial?.material||model.roadMaterial,tier:governor.tier});if(westMarket)extended=westMarket.profile;else{westCorridor.dispose();westCorridor=null;}}if(!await nextStartupStage(7,'Village links ready · connecting longer railway lines'))return null;if(countryCorridor&&regionalShuttle){const eastRail=createEastRailCorridor(model.scene,{profile:extended,roadSample:regionalRoadAt,countryCorridor,existingShuttle:regionalShuttle,solidBounds:[...model.colliders,...(capitalArchitecture?.plan.colliders||[]),...(capitalRoadside?.plan.solids||[]),...(cedarRoad?.plots||[]).map(p=>p.bounds)]});if(eastRail){regionalShuttle=combineRegionalShuttles(regionalShuttle,eastRail);const onward=createSandstoneRail(model.scene,{profile:extended,roadSample:regionalRoadAt,countryCorridor,eastReach,existingShuttle:regionalShuttle,solidBounds:model.colliders});if(onward){regionalShuttle=combineRegionalShuttles(regionalShuttle,onward);const eastReachRail=createEastReachRail(model.scene,{profile:extended,roadSample:regionalRoadAt,eastReach,existingShuttle:regionalShuttle,solidBounds:model.colliders});if(eastReachRail){regionalShuttle=combineRegionalShuttles(regionalShuttle,eastReachRail);regionalShuttle=activateSandstoneEastThrough(regionalShuttle,{profile:extended,roadSample:regionalRoadAt,solidBounds:model.colliders});}}}}if(westCorridor&&apexExpressway&&regionalShuttle){const westRail=createWestFoothillRail(model.scene,{profile:extended,roadSample:regionalRoadAt,existingShuttle:regionalShuttle,apex:apexExpressway,solidBounds:model.colliders,nearObstacles:(x,z,r)=>apexExpressway.nearObstacles(x,z,r)});if(westRail)regionalShuttle=combineRegionalShuttles(regionalShuttle,westRail);}if(westCorridor&&westMarket&&regionalShuttle){const ridgeRail=createWestRidgeRail(model.scene,{profile:extended,roadSample:regionalRoadAt,existingShuttle:regionalShuttle,westCorridor,westMarket,solidBounds:model.colliders,nearObstacles:(x,z,r)=>apexExpressway?.nearObstacles(x,z,r)||[]});if(ridgeRail){regionalShuttle=combineRegionalShuttles(regionalShuttle,ridgeRail);regionalShuttle=activateNorthRidgeThroughRail(regionalShuttle,{profile:extended,roadSample:regionalRoadAt,solidBounds:[...model.colliders,...westMarket.solids],nearObstacles:(x,z,r)=>apexExpressway?.nearObstacles(x,z,r)||[]});}}if(westCorridor&&westMarket){sylvanRoad=createSylvanWestbankRoad(model.scene,{base:extended,market:westMarket,existingWest:westCorridor,material:model.roadMaterial?.material||model.roadMaterial,railReserve:(x,z,r)=>!!regionalShuttle?.reserve(x,z,r),oldSolids:westMarket.solids});if(sylvanRoad){extended=sylvanRoad.profile;if(regionalShuttle){const eastBankRail=createSylvanEastRail(model.scene,{through:true,profile:extended,roadSample:regionalRoadAt,sylvanRoad,westMarket,westCorridor,existingShuttle:regionalShuttle,solidBounds:[...model.colliders,...westMarket.solids]});if(eastBankRail){regionalShuttle=combineRegionalShuttles(regionalShuttle,eastBankRail);regionalShuttle=activateWestSylvanThrough(regionalShuttle,{profile:extended,roadSample:regionalRoadAt,sylvanRoad,solidBounds:[...model.colliders,...westMarket.solids],nearObstacles:(x,z,r)=>apexExpressway?.nearObstacles(x,z,r)||[]});regionalShuttle=activateCapitalWestThrough(regionalShuttle,{profile:extended,roadSample:regionalRoadAt,solidBounds:[...model.colliders,...westMarket.solids],nearObstacles:(x,z,r)=>apexExpressway?.nearObstacles(x,z,r)||[]});}}sylvanTown=createSylvanRiverside(model.scene,{base:extended,road:sylvanRoad,material:model.roadMaterial?.material||model.roadMaterial,tier:governor.tier,hasTileAt:(x,z)=>!!continent?.hasTileAt(x,z),railReserve:(x,z,r)=>!!regionalShuttle?.reserve(x,z,r)});if(sylvanTown)extended=sylvanTown.profile;}}if(!await nextStartupStage(8,'River crossing ready · connecting Harvest highway'))return null;if(sylvanRoad&&harvestTown?.plan){harvestTrunk=createHarvestTrunkRoad(model.scene,{base:extended,sylvan:sylvanRoad,harvest:harvestTown,material:model.roadMaterial?.material||model.roadMaterial,railReserve:(x,z,r)=>!!regionalShuttle?.reserve(x,z,r),oldSolids:[...harvestTown.plotBounds,...(harvestExisting?.occupied||[])]});if(harvestTrunk)extended=harvestTrunk.profile;}if(regionalShuttle){regionalShuttle=activateCedarThroughRail(regionalShuttle,{profile:extended,roadSample:regionalRoadAt,solidBounds:[...model.colliders,...(capitalArchitecture?.plan.colliders||[]),...(capitalRoadside?.plan.solids||[]),...(cedarRoad?.plots||[]).map(p=>p.bounds)]});upgradeRegionalRailcars(regionalShuttle);}airfields=createCountryAirfields(model.scene,{base:extended,west:westCorridor,east:eastReach,railReserve:(x,z,r)=>!!regionalShuttle?.reserve(x,z,r),solidBounds:[...model.colliders,...(westMarket?.solids||[]),...(sylvanTown?.solids||[])]});extended=airfields.profile;if(westCorridor&&westMarket){ridgeGreen=createRidgeGreen(model.scene,{base:extended,road:westCorridor,railReserve:(x,z,r)=>!!regionalShuttle?.reserve(x,z,r),airfieldReserve:(x,z,r)=>!!airfields?.near(x,z,r),oldSolids:[...westMarket.solids,...(sylvanTown?.solids||[])],material:model.roadMaterial?.material||model.roadMaterial,tier:governor.tier,hasTileAt:(x,z)=>!!continent?.hasTileAt(x,z)});if(ridgeGreen)extended=ridgeGreen.profile;}if(countryCorridor&&sandstoneDistricts){caravanQuarter=createCaravanQuarter(model.scene,{base:extended,road:countryCorridor,railReserve:(x,z,r)=>!!regionalShuttle?.reserve(x,z,r),airfieldReserve:(x,z,r)=>!!airfields?.near(x,z,r),oldSolids:[...(sandstoneDistricts.layout?.solids||[]),...model.colliders.filter(b=>b.maxX>CARAVAN_QUARTER.minX-20&&b.minX<CARAVAN_QUARTER.maxX+30&&b.maxZ>CARAVAN_QUARTER.minZ-20&&b.minZ<CARAVAN_QUARTER.maxZ+20)],material:model.roadMaterial?.material||model.roadMaterial,tier:governor.tier});if(caravanQuarter)extended=caravanQuarter.profile;}if(eastVillage){eastWorkyard=createEastWorkyard(model.scene,{base:extended,village:eastVillage,railReserve:(x,z,r)=>!!regionalShuttle?.reserve(x,z,r),airfieldReserve:(x,z,r)=>!!airfields?.near(x,z,r),oldSolids:[...eastVillage.solids,...(eastVillage.farm?.solids||[]),...(eastVillage.industry?.solids||[]),...(eastReach?.service?.solids||[]),...model.colliders.filter(b=>b.maxX>EAST_WORKYARD.minX-30&&b.minX<EAST_WORKYARD.maxX+30&&b.maxZ>EAST_WORKYARD.minZ-35&&b.minZ<EAST_WORKYARD.maxZ+20)],material:model.roadMaterial?.material||model.roadMaterial,tier:governor.tier,hasTileAt:(x,z)=>!!continent?.hasTileAt(x,z)});if(eastWorkyard)extended=eastWorkyard.profile;}if(sylvanTown?.orchard&&sylvanRoad){const joined=attachOrchardLane(model.scene,{base:extended,town:sylvanTown,road:sylvanRoad,railReserve:(x,z,r)=>!!regionalShuttle?.reserve(x,z,r),airfieldReserve:(x,z,r)=>!!airfields?.near(x,z,r),oldSolids:[...(westMarket?.solids||[]),...(ridgeGreen?.solids||[])],material:model.roadMaterial?.material||model.roadMaterial,tier:governor.tier,hasTileAt:(x,z)=>!!continent?.hasTileAt(x,z)});if(joined){sylvanTown=joined;extended=joined.profile;}}// Survey real at-grade junctions on Apex before enabling high-speed input.
    apexExpressway?.setCrossingRoads([westCorridor,countryCorridor,eastReach,sylvanRoad,harvestTrunk]);if(!await nextStartupStage(9,'Regional connections ready · preparing world and controls'))return null;sunsetPort=createSunsetCargoHarbour(model.scene,{profile:extended,tier:governor.tier,physicalTileAt:(x,z)=>continent?.physicalTileAt(x,z)});if(sunsetPort){const prior=extended.capitalDevelopmentNear,reserve=sunsetPort.reserve;extended.capitalDevelopmentNear=(x,z,r=0)=>!!prior?.(x,z,r)||reserve(x,z,r);const oldRoadNear=extended.continentalRoadNear;extended.continentalRoadNear=(x,z,r=0)=>!!oldRoadNear?.(x,z,r)||!!sunsetPort.plan.roadAt(x,z);sunsetCity=createSunsetLogisticsCity(model.scene,{profile:extended,port:sunsetPort.plan,tier:governor.tier,physicalTileAt:(x,z)=>continent?.physicalTileAt(x,z),railReserve:(x,z,r)=>!!regionalShuttle?.reserve(x,z,r),airfieldReserve:(x,z,r)=>!!airfields?.near(x,z,r)});if(sunsetCity){const reserved=extended.capitalDevelopmentNear,roadNear=extended.continentalRoadNear;extended.capitalDevelopmentNear=(x,z,r=0)=>!!reserved?.(x,z,r)||sunsetCity.reserve(x,z,r);extended.continentalRoadNear=(x,z,r=0)=>!!roadNear?.(x,z,r)||sunsetCity.plan.sample(x,z)?.kind==='road';}}if(westCorridor){astraShoulder=planAstraShoulder(extended,westCorridor,{reserve:(x,z,r)=>!!regionalShuttle?.reserve(x,z,r),airfieldNear:(x,z,r)=>!!airfields?.near(x,z,r)});if(astraShoulder){extended=createAstraPeakProfile(extended,{shoulder:astraShoulder});astraTrail=astraMapTrail(extended.heightAt,astraShoulder);astraRamp=createAstraShoulderVisual(model.scene,astraShoulder);astraSnow=createAstraSnowfall(model.scene,{profile:extended,tier:governor.tier});}}if(runtime.coordinatedRailReview===true&&regionalShuttle){regionalShuttle=activateCedarThroughReview(model.scene,regionalShuttle,{enabled:true,profile:extended,roadSample:regionalRoadAt,solidBounds:[...model.colliders,...(capitalArchitecture?.plan.colliders||[]),...(capitalRoadside?.plan.solids||[]),...(cedarRoad?.plots||[]).map(p=>p.bounds),...(eastVillage?.solids||[]),...(sandstoneDistricts?.layout?.solids||sandstoneDistricts?.solids||[]),...(caravanQuarter?.solids||[]),...(eastWorkyard?.solids||[]),...(eastReach?.service?.solids||[]),...(ridgeGreen?.solids||[]),...(woodlandHamlets?.plotBounds||[]),...(sylvanTown?.orchard?.solids||[]),...(sylvanTown?.orchardLane?.solids||[]),...(sunsetPort?.plan?.solids||[]),...(sunsetCity?.plan?.solids||[]),...(westMarket?.solids||[]),...(sylvanTown?.solids||[])],west:westCorridor,east:eastReach,airfields,protectedPhysical:isProtectedSoutheastPhysical});if(regionalShuttle.throughReviewError)model.scene.userData.throughReviewError=regionalShuttle.throughReviewError;}continent=createContinentalTerrain(model.scene,{profile:extended,tier:governor.tier});model.setContinentalProfile?.(extended,{nearObstacles:(x,z,r)=>regionSolids({x,z},r),companionTerrainFor:p=>regional(p.x,p.z)?{heightAt:travelGroundHeight,waterAt:(x,z,r)=>worldTerrain().waterAt(x,z,r),surfaceAt:pedestrianFloor}:null});continent.update(state);if(cedarRoad)cedarCivic=createCedarCivic(model.scene,{profile:extended,tier:governor.tier,physicalTileAt:(x,z)=>continent.physicalTileAt(x,z),nearObstacles:(x,z,r)=>[...continent.nearPlannedObstacles(x,z,r),...(capitalArchitecture?.nearObstacles(x,z,r)||[])]});continentLife=createContinentalLife(model.scene,{terrain:extended,terrainLayer:{nearObstacles:(x,z,r)=>[...continent.nearObstacles(x,z,r),...(regionalFeatures?.nearObstacles(x,z,r)||[]),...(regionalResidents?.obstacles({x,z})||[]),...(cedarCivic?.nearObstacles(x,z,r)||[]),...(harvestTown?.nearObstacles(x,z,r)||[]),...(woodlandHamlets?.nearObstacles(x,z,r)||[]),...(ridgeGreen?.nearObstacles(x,z,r)||[]),...(eastWorkyard?.nearObstacles(x,z,r)||[]),...(caravanQuarter?.nearObstacles(x,z,r)||[]),...(sunsetCity?.nearObstacles(x,z,r)||[])]},tier:governor.tier});regionalHotel=createRegionalHotel(model.scene,{profile:extended,tier:governor.tier,physicalTileAt:(x,z)=>continent.physicalTileAt(x,z),nearObstacles:(x,z,r)=>continent.nearPlannedObstacles(x,z,r)});if(regionalHotel?.access){const prior=extended.capitalDevelopmentNear,reserve=regionalHotel.access.reserve;extended.capitalDevelopmentNear=(x,z,r=0)=>!!prior?.(x,z,r)||reserve(x,z,r);}regionalFeatures=createRegionalFeatureStream(model.scene,{profile:extended,tier:governor.tier,nearObstacles:(x,z,r)=>continent.nearPlannedObstacles(x,z,r),hasTileAt:(x,z)=>continent.hasTileAt(x,z)});regionalResidents=createRegionalResidents(model.scene,{profile:extended,tier:governor.tier,hasTileAt:(x,z)=>continent.hasTileAt(x,z),features:()=>regionalFeatures,cedar:cedarRoad,harvestTown,sandstoneDistricts:{zoneAt:p=>caravanQuarter?.zoneAt(p)||sandstoneDistricts?.zoneAt(p),residentAnchors:()=>[...(caravanQuarter?.residentAnchors()||[]),...(sandstoneDistricts?.residentAnchors()||[])]},nearObstacles:(x,z,r)=>[...continent.nearObstacles(x,z,r),...(regionalFeatures?.nearObstacles(x,z,r)||[]),...(continentLife?.obstacles({x,z})||[]),...(cedarCivic?.nearObstacles(x,z,r)||[]),...(capitalArchitecture?.nearObstacles(x,z,r)||[]),...(harvestTown?.nearObstacles(x,z,r)||[]),...(woodlandHamlets?.nearObstacles(x,z,r)||[]),...(sandstoneDistricts?.nearObstacles(x,z,r)||[]),...(eastWorkyard?.nearObstacles(x,z,r)||[]),...(caravanQuarter?.nearObstacles(x,z,r)||[]),...(sunsetCity?.nearObstacles(x,z,r)||[])]});if(highway)regionalTraffic=createRegionalTraffic(model.scene,{highway,capitalExpansion,cedar:cedarRoad,harvestTown,sylvanTown,sylvanRoad,sample:regionalRoadAt,tier:governor.tier,insideCity,nearObstacles:(x,z,r)=>regionSolids({x,z},r).filter(b=>b.kind!=='regional vehicle'),existingVehicles:p=>model.cityLife.movingObstacles?.(p)||[]});regionalGrass=createRegionalGrass(model.scene,{profile:extended,tier:governor.tier,nearObstacles:(p,r)=>[...regionSolids(p,r),...(regionalFeatures?.layout?.fields||[]).map(f=>f.bounds),...(regionalHotel?.stats.loaded?[regionalHotel.plotBounds]:[]),...(harvestTown?.plotBounds||[]),...(woodlandHamlets?.plotBounds||[])]});regionMap=createContinentMap({plot:map,cityMap:cityMap.svg,marker:q('.flight-marker'),bounds:CONTINENT_BOUNDS,coast:CAPITAL_BAY_COAST,islands:SOUTHEAST_ISLANDS,airportSurveys:SOUTHEAST_AIRPORT_SURVEYS,rivers:CONTINENT_RIVERS,lakes:CONTINENT_LAKES,plannedRoads:CONTINENT_ROADS,plannedRails:CONTINENT_RAIL,biomeAt:capitalBayGeography,cove:{...CORAL_COVE,islandCenter:{x:CORAL_COVE.x+(.432*287+.901*201)/(.432**2+.901**2),z:CORAL_COVE.z+(-.901*287+.432*201)/(.432**2+.901**2)}},terrainSample:extended.continentSample,capitalTerrainSample:extended.continentSample,districtPads:available(),destinations:CONTINENT_DESTINATIONS.map(namedHarvestDestination),localTerrainContours:astraShoulder?astraMapContours(extended.heightAt):[],localSites:[...(astraShoulder?[{...ASTRA_PEAK,regionType:"mountain"},{id:"astra-peak-trailhead",name:"Astra Peak trailhead",x:astraShoulder.end.x,z:astraShoulder.end.z,regionType:"mountain"}]:[]),...(sunsetPort?.destinations||[]),...(airfields?.destinations||[]),HARVEST_VILLAGE,DESERT_SITE,CAPITAL_NORTH_RIVER_BANK,CAPITAL_UPPER_POOL_BANK,CAPITAL_TRIBUTARY_POOL_BANK,DAM_APPROACH,...(regionalHotel?.site?[CORAL_HOTEL]:[]),...(regionalHotel?.access?[CORAL_OVERLOOK]:[]),...(cedarRoad?[CEDAR_JUNCTION_ZONE]:[]),...(harvestTown?.destination?[harvestTown.destination]:[]),...(harvestTown?.neighbourhoodDestination?[harvestTown.neighbourhoodDestination]:[]),...(woodlandHamlets?.destinations||[]),...(mountainRail?.stations||[]),...(eastReach?[EAST_REACH_SITE]:[]),...(eastVillage?[EAST_REACH_VILLAGE]:[]),...(eastWorkyard?[EAST_WORKYARD]:[]),...(westMarket?[WEST_MARKET_CENTRE]:[]),...(ridgeGreen?[RIDGE_GREEN]:[]),...(caravanQuarter?[CARAVAN_QUARTER]:[]),...(sylvanRoad?[sylvanRoad.forkDestination,sylvanRoad.bridgeDestination,SYLVAN_WESTBANK]:[]),...(sylvanTown?[SYLVAN_RIVERSIDE,...(sylvanTown.orchard?[ORCHARD_RIDGE_VILLAGE]:[]),...(sylvanTown.orchardLane?[ORCHARD_LANE]:[])]:[]),...(harvestTrunk?[HARVEST_TRUNK_GATE]:[]),...(sunsetCity?.destinations||[])],localFacilityDecks:sunsetPort?.mapDecks||[],localWalks:[...(astraTrail.length?[astraTrail]:[]),...(sunsetPort?.mapWalks||[]),...HARVEST_WALK_PATHS,...(regionalShuttle?.mapWalks||(regionalShuttle?.lines||[regionalShuttle]).filter(Boolean).flatMap(l=>(l.plan?.approaches||[]).map(a=>a.points||[]))),...(harvestTown?.plan?.paths||[]).map(p=>p.points||[]),...(woodlandHamlets?.localWalks||[]),...(eastVillage?.footways||[]).map(p=>p.points||[]),...(eastWorkyard?.walkways||[]),...(westMarket?.walkways||[]),...(ridgeGreen?.walkways||[]),...(caravanQuarter?.walkways||[]),...(sylvanTown?.orchardLane?.footways||[]).map(p=>p.points||[]),...(regionalHotel?.access?.plan.paths||[]),...(sunsetCity?.mapWalks||[])],localRunways:airfields?.runwayPaths||[],localRoads:[...(sunsetPort?.mapPaths||[]),...(airfields?.mapPaths||[]),...(highway?.mapPaths||[highway?.sections||[]]),...(capitalExpansion?.mapPaths||[]),...(apexExpressway?.mapPaths||[]),...(cedarRoad?.mapPaths||[]),...(harvestTown?.mapPaths||[]),...(woodlandHamlets?.mapPaths||[]),...(countryCorridor?.mapPaths||[]),...(eastReach?.mapPaths||[]),...(eastVillage?.mapPaths||[]),...(eastWorkyard?.mapPaths||[]),...(westCorridor?.mapPaths||[]),...(sylvanRoad?.mapPaths||[]),...(harvestTrunk?.mapPaths||[]),...(sylvanTown?.mapPaths||[]),...(westMarket?.paths||[]),...(ridgeGreen?.mapPaths||[]),...(sandstoneDistricts?.mapPaths||[]),...(caravanQuarter?.mapPaths||[]),...(sunsetCity?.mapPaths||[])],countryRoads:[...(airfields?.mapPaths||[]),...(highway?.mapPaths||[]),...(apexExpressway?.mapPaths||[]),...(countryCorridor?.mapPaths||[]),...(eastReach?.mapPaths||[]),...(westCorridor?.mapPaths||[]),...(sylvanRoad?.mapPaths||[]),...(harvestTrunk?.mapPaths||[])],localCorridorNear:p=>!!sunsetPort?.reserve(p.x,p.z,35)||!!sunsetCity?.reserve(p.x,p.z,35)||!!airfields?.near(p.x,p.z,35)||!!countryCorridor?.roadNear(p.x,p.z,35)||!!eastReach?.roadNear(p.x,p.z,35)||!!eastVillage?.localRoadNear(p.x,p.z,30)||!!eastWorkyard?.developmentNear(p.x,p.z,30)||!!westCorridor?.roadNear(p.x,p.z,35)||!!sylvanRoad?.roadNear(p.x,p.z,35)||!!harvestTrunk?.roadNear(p.x,p.z,35)||!!westMarket?.developmentNear(p.x,p.z,30)||!!ridgeGreen?.developmentNear(p.x,p.z,30)||!!caravanQuarter?.developmentNear(p.x,p.z,30)||!!sylvanTown?.orchardLane?.developmentNear(p.x,p.z,30),localRails:regionalShuttle?.mapPaths||[],localRailStations:regionalShuttle?.stations||[],localWaterMeshes:['North winding river extension','Upper Capital river continuous terrain-clipped reach','Capital mountain cascade physical water','Capital upper mountain pool physical water','Capital tributary mountain spring','Capital tributary descending cascade','Mountain reservoir controlled spillway','South winding river estuary'].map(name=>model.organicTerrain?.root?.getObjectByName(name)).filter(Boolean),localRange:apexExpressway?6500:3000,cityBounds:{minX:LIMITS.minX,maxX:LIMITS.maxX,minZ:LIMITS.far,maxZ:LIMITS.near}});}winterSurface=createWinterSurface(model.scene,{terrainMaterials:[model.organicTerrain?.ground?.material],roadMaterials:[model.roadMaterial?.material,model.avenueRoad?.material],pavingMaterials:[model.pavingMaterial],roots:()=>[model.localGrass?.root,continent?.root,regionalGrass?.root,capitalExpansion?.root,capitalRoadside?.root,apexExpressway?.root,cedarRoad?.root,cedarFrontages?.root,harvestTown?.root,woodlandHamlets?.root,countryCorridor?.root,eastReach?.root,eastVillage?.root,eastWorkyard?.root,westCorridor?.root,westMarket?.root,ridgeGreen?.root,caravanQuarter?.root,sylvanRoad?.root,harvestTrunk?.root,sylvanTown?.root,sunsetCity?.root].filter(Boolean),tier:governor.tier});winterSurface.setWeather(q('[data-weather]').value);if(model.villa){const ns='http://www.w3.org/2000/svg',marker=document.createElementNS(ns,'circle');marker.setAttribute('cx',String(model.villa.site.x));marker.setAttribute('cy',String(model.villa.site.z));marker.setAttribute('r','4');marker.setAttribute('fill','#f2d5a5');marker.setAttribute('stroke','#45352d');const title=document.createElementNS(ns,'title');title.textContent='Coastal Mansion';marker.append(title);cityMap.svg.append(marker)}if(model.waterMaterial)planar=createPlanarWaterReflection(renderer,model.scene,model.waterMaterial,{waterAt:(x,z)=>worldTerrain()?.waterAt(x,z),sky:model.sky,restoreRenderStreams:()=>model.restoreRenderStreams?.(),size:mobile?256:512});gameScene=createGameScene(model.scene,model.drone,textures);rides=createRides(model.scene,lite,{wardrobe:progress.wardrobe,playerOptions:runtime.playerOptions||{},onWardrobeStatus:text=>{const status=q('[data-wardrobe-status]');if(status)status.textContent=text;if(text.includes('could not load'))toast(text)}});impactParticles=createImpactParticles(model.scene,{tier:governor.tier});ambientDust=createAmbientDust(model.scene,{terrain:()=>worldTerrain(),tier:governor.tier});startPhysics();resize();progressBar.value=10;
    loading=false;clearTimeout(watchdog);q('.flight-loading').hidden=true;q('.flight-hud').hidden=false;
    state.y=.67;verifiedPlayer(PA.START_TAKEOFF);transition={revision:player.snapshot().revision,elapsed:0,duration:1.5,from:{...state},to:{x:0,z:5,y:4.4}};
    // Start streaming only after launch. Decorative HDR/bloom setup waits until flight.
    artwork.near(state,selected);
    artworkTimer=setTimeout(()=>{if(!disposed)artwork.start()},300);queueHighGraphics(8500);
    audio?.effect('takeoff');
    canvas.focus({preventScroll:true});raf=requestAnimationFrame(frame);
  }catch(e){
    error('This device could not load the 3D world. The full portfolio is still available.');
    console.warn('Drone initialization:',e?.stack||e?.message);
  }
  return disposed?null:exit;
  } catch(e) {
    releasePhysics();controller.abort();audio?.close();renderer?.dispose();restorePage();console.error('AIR setup failed:',e?.stack||e);throw e;
  }
}
