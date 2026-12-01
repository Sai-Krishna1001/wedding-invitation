# Pseudocode for the wedding journey

The blocks describe the order of operations and the state each interaction needs. Each chapter takes a local position from the shared camera path. The same wedding data supplies the title, family invitation, calendar, schedules, venue and RSVP options.

## Shared scroll and rendering

```text
Measure the document start, sticky span and end of each chapter
Give each chapter one unit of travel along the camera path
Map the opening above the first chapter to the descent from the sky

On scroll or viewport change
  Find the current chapter and its local scroll progress
  Map the sticky span to most of its unit
  Map the remaining scroll to the transition into the next chapter
  Send the position to the camera, light, scene groups and text cues

On every render frame
  Ease the camera toward the position and look target for the current path point
  Use portrait framing offsets when the viewport is narrow
  Blend sky, fog and lighting from the current phase of the wedding day
  Update the active visual interactions from pointer and chapter progress
  Publish interface state when a visible result changes

On chapter navigation
  Convert the selected chapter's path position back to a document offset
  Scroll there and update the current chapter indicator
```

At the input layer, keep track of pointer position and whether a press becomes a tap or drag. Let links, buttons and form controls handle their own input. Use lower camera sway when the guest asks for reduced motion. Enable audio after a gesture and respect the mute setting.

## 1. Lantern opening

```text
Start the shared canvas with sky, lanterns and the couple's title
Show the date and city in the page once the opening scene is ready
Load the temple behind the haze while the title appears
When the temple and minimum intro duration are ready, begin revealing the world
Also start the reveal after a timeout if readiness stalls
Ease the haze away, then unlock scrolling and enable the entrance link
```

## 2. Gopuram arrival

```text
Use the opening's scroll distance to move from the clouds toward the tower
Bring the stone base, palms and painted gopuram into view as the haze clears
Frame the tower and title using the current aspect ratio
At the hero position, show the invitation line and scroll cue
```

## 3. Gopuram ascent

```text
Ease between camera poses from the approach to the upper tiers
Make the corresponding line of copy visible during each reading beat
Bring the view down toward the doorway at the next chapter boundary
When scrolling backward, sample the same poses and reading beats in reverse
```

## 4. The Threshold

```text
Prepare the finished kolam and a map of the order in which it is drawn
Set reveal progress from the guest's scroll position
If a pointer traces near the active line or the guest taps the floor
  Advance the interaction's reveal progress
Show the greater of scroll progress and interaction progress
Swing the wooden doors open as the camera approaches
If the guest brushes or taps a bell, briefly swing it and ring it if sound is enabled
```

## 5. The Pillar Hall, palm leaves and family scrolls

```text
Place repeated granite columns and reliefs along the corridor
As the camera advances, light the aisle and move a warm light with the pointer
Fan open the palm leaves in the invitation beat
For each family scroll, combine its scroll-driven progress with its gesture progress
Advance gesture progress on a downward drag or a tap near the scroll
Unroll the fabric and reveal the family inscription at the combined progress
```

## 6. Our Story

```text
Lay out the moments in order with their corresponding photo groups
As chapter progress advances, ease from one centered moment to the next
Draw the looping kolam line in proportion to chapter progress
If a frame is dragged, follow the hand and spring back on release
Open the tapped photo or the first photo of the current moment from the gallery button
Pause page scrolling while the gallery is open
On close or Escape, resume scrolling and return keyboard focus
```

## 7. Muhurtham

```text
Keep five wick states and a count of lit wicks
While the lamp is active, hit-test the wick positions against pointer or tap input
If a touch misses the wicks, advance to the next unlit wick
Late in the chapter, light any remaining wicks in sequence
When the lit count grows, reveal the next medallion
Allow a revealed medallion to turn when selected
When all five are lit, show the countdown and both calendar actions
Compute remaining time from the wedding instant, with a floor of zero
Build the calendar entries from the ceremony start, end and location
```

## 8. The Celebrations

```text
Make one card per celebration and show its photo, meaning and schedule first
When activated by click, tap or keyboard, toggle the card face
Show venue, dress code and swatches on the reverse
Ease desktop pointer tilt back to center when the guest leaves the card
Use the hovered, focused or most visible card to tint the surrounding night scene
```

## 9. The Venue

```text
Show the diorama on the left or above the address card, depending on available space
On drag start, remember the pointer location and model angle
Set the target angle from the horizontal drag distance, or step it from the rotation buttons
Ease the miniature toward the target angle
Keep directions, contact links and expandable travel notes in the page
```

## 10. The Feast

```text
Start with an empty banana leaf and an ordered dish list
On a scene tap or the serve button, advance by one dish up to the list length
Reveal that dish at its assigned place and announce its name and description
When the list is exhausted, offer to clear the leaf
On reset, hide all dishes and return to the beginning of the list
```

## 11. Your Reply

```text
Prefill the guest link's name when the name input is empty
Bind attendance, guest-count lamps, celebration choices and meal choice to form state
Align semantic form controls with the current camera projection of the shrine
If the name is missing, focus its field before starting a seal
When a pointer hold reaches its threshold or a keyboard user activates the seal
  Check that a submission is not already sending
  Send the reply with zero guests and no events for a decline

On the server
  Parse the reply, require a name and bound the fields
  Forward it to the configured destination or save it to the project's data store
  Return the result to the interface

On acknowledgement, confirm the reply and play the seal effect
On failure, show the retry state and preserve the guest's selections
```

## 12. Shower Your Blessings

```text
Read the shared count and recent lamps when the page loads
When the guest taps or drags in the chapter, spawn rice and petals from a particle pool
Increase the displayed count and collect the increment for the next batch
Send accumulated increments to the server on a short timer
On a written blessing, create a local floating lamp and post the message
Sanitize and store the message on the server and increase the count
When serving recent lamps, return each public message with its ID
Animate the lamps drifting over the water
```

## 13. A Thousand Lamps

```text
When the guest reaches the final courtyard, await a scene tap
Start the wave when the guest taps, scrolls farther or waits briefly
For each lamp, derive its ignition time from distance to the first flame
Raise the flames as the wave reaches them
When the final lamp is lit, announce completion and show the closing lines
On Return to the beginning, scroll back to the gopuram
```

## Scene loading and mobile performance

```text
When approaching a chapter, mount its 3D group ahead of time while hidden
Warm shaders and upload textures in small batches
Show the group in its visible range and refresh static shadows
Keep the group briefly after passing it so small scroll reversals are cheap
After leaving its range, release geometry, materials and textures owned by that group
Keep assets that are still shared by a visible group

Sample frame timing and react to sustained load
Lower render scale under pressure within the device's allowed range
Restore detail after performance recovers
```

See [prompts.md](prompts.md) for inputs and acceptance checks for each section.
