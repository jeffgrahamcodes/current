// Shared test data for the engine, storage, save code, and summary tests.
export const FINISHED_STATE = {
  format: 1,
  theme: "dark",
  chapters: {
    ch1: {
      lessonsDone: ["l1", "l2", "l4", "l3"],
      editors: {
        l1: { code: 'place = "the corner of my block"\nprint("The crew is at", place)', answers: "" },
        l2: { code: 'name = input("What is your name? ")\nprint("Welcome to the crew,", name)', answers: "Sam" },
        l3: {
          code: 'rooms = int(input("How many rooms? "))\nlights = rooms * 4\nprint("Lights to check: " + str(lights))',
          answers: "5",
        },
        c1: { code: 'name = input("Name: ")\nprint("Crew member:", name)\nprint("Status: ready")', answers: "Jordan" },
        c2: {
          code: 'name = input("Name: ")\njob = input("Job: ")\nprint(name + " is on " + job + ".")',
          answers: "Jordan\nwiring",
        },
        c3: {
          code:
            'rooms = int(input("How many rooms? "))\nper_room = int(input("Lights in each room? "))\n' +
            'lights = rooms * per_room\nprint("Lights to check:", lights)\nprint("Batteries needed:", lights * 2)',
          answers: "3\n4",
        },
      },
      checkpoints: {
        c1: { failedChecks: 0, lastFailedHash: null, hintsOpened: 0, solutionViewed: false, passed: true, points: 10 },
        c2: {
          failedChecks: 1,
          lastFailedHash: "9f2c41aa",
          hintsOpened: 0,
          solutionViewed: false,
          passed: true,
          points: 7,
        },
        c3: {
          failedChecks: 3,
          lastFailedHash: "0b7d14e2",
          hintsOpened: 2,
          solutionViewed: true,
          passed: true,
          points: 0,
        },
      },
      journal: {
        j1: "I read the error and added the missing quote.",
        j2: "I knew that input() gives text, so I used int() on the rooms.",
      },
    },
  },
};

export const CHAPTER_1 = {
  id: "ch1",
  number: 1,
  title: "Open the Doors",
  steps: [
    { id: "l1", kind: "lesson", title: "Say it with print" },
    { id: "l2", kind: "lesson", title: "Ask with input" },
    { id: "c1", kind: "checkpoint", title: "Sign the crew in" },
    { id: "l4", kind: "lesson", title: "Join text with +" },
    { id: "c2", kind: "checkpoint", title: "Post the jobs" },
    { id: "l3", kind: "lesson", title: "Text and numbers" },
    { id: "c3", kind: "checkpoint", title: "Count the power" },
  ],
  journal: [
    { id: "j1", prompt: "Think about a time today when your code didn't do what you wanted. What did you try first?" },
    { id: "j2", prompt: "What did you already know that helped you today?" },
  ],
};

// Progress saved by the three-lesson Chapter 1 (steps l1, l2, l3, c1, c2, c3), from before the
// playtest change. Made on 2026-12-22 by playing that version in Chrome, then copied here as it
// came out, so the tests can show it still loads (R-45). Never regenerate these.
// The journal was still Locked in the in-progress game, so its entry went in through storage.
export const OLD_IN_PROGRESS_STATE = {
  format: 1,
  theme: "system",
  chapters: {
    ch1: {
      lessonsDone: ["l1", "l2", "l3"],
      editors: {
        l1: { code: 'place = "the corner of my block"\nprint("The crew is at", place)', answers: "" },
        l2: { code: 'name = input("What is your name? ")\nprint("Welcome to the crew,", name)', answers: "Sam" },
        c1: { code: 'name = input("Name: ")\nprint("Crew member:", name)\nprint("Status: ready")', answers: "Jordan" },
        c2: {
          code: 'name = input("Name: ")\njob = input("Job: ")\nprint(name, "is on", job, ".")',
          answers: "Jordan\nwiring",
        },
      },
      checkpoints: {
        c1: { failedChecks: 0, lastFailedHash: null, hintsOpened: 0, solutionViewed: false, passed: true, points: 10 },
        c2: {
          failedChecks: 1,
          lastFailedHash: "9be7eb04",
          hintsOpened: 0,
          solutionViewed: false,
          passed: false,
          points: 0,
        },
      },
      journal: { j1: "I read the error and added the missing quote." },
    },
  },
};

export const OLD_IN_PROGRESS_SAVE_CODE =
  "CUR1.eyJmb3JtYXQiOjEsImNoYXB0ZXJzIjp7ImNoMSI6eyJsZXNzb25zRG9uZSI6WyJsMSIsImwyIiwibDMiXSwiZWRpdG9ycyI6eyJsMSI6eyJjb2RlIjoicGxhY2UgPSBcInRoZSBjb3JuZXIgb2YgbXkgYmxvY2tcIlxucHJpbnQoXCJUaGUgY3JldyBpcyBhdFwiLCBwbGFjZSkiLCJhbnN3ZXJzIjoiIn0sImwyIjp7ImNvZGUiOiJuYW1lID0gaW5wdXQoXCJXaGF0IGlzIHlvdXIgbmFtZT8gXCIpXG5wcmludChcIldlbGNvbWUgdG8gdGhlIGNyZXcsXCIsIG5hbWUpIiwiYW5zd2VycyI6IlNhbSJ9LCJjMSI6eyJjb2RlIjoibmFtZSA9IGlucHV0KFwiTmFtZTogXCIpXG5wcmludChcIkNyZXcgbWVtYmVyOlwiLCBuYW1lKVxucHJpbnQoXCJTdGF0dXM6IHJlYWR5XCIpIiwiYW5zd2VycyI6IkpvcmRhbiJ9LCJjMiI6eyJjb2RlIjoibmFtZSA9IGlucHV0KFwiTmFtZTogXCIpXG5qb2IgPSBpbnB1dChcIkpvYjogXCIpXG5wcmludChuYW1lLCBcImlzIG9uXCIsIGpvYiwgXCIuXCIpIiwiYW5zd2VycyI6IkpvcmRhblxud2lyaW5nIn19LCJjaGVja3BvaW50cyI6eyJjMSI6eyJmYWlsZWRDaGVja3MiOjAsImxhc3RGYWlsZWRIYXNoIjpudWxsLCJoaW50c09wZW5lZCI6MCwic29sdXRpb25WaWV3ZWQiOmZhbHNlLCJwYXNzZWQiOnRydWUsInBvaW50cyI6MTB9LCJjMiI6eyJmYWlsZWRDaGVja3MiOjEsImxhc3RGYWlsZWRIYXNoIjoiOWJlN2ViMDQiLCJoaW50c09wZW5lZCI6MCwic29sdXRpb25WaWV3ZWQiOmZhbHNlLCJwYXNzZWQiOmZhbHNlLCJwb2ludHMiOjB9fSwiam91cm5hbCI6eyJqMSI6IkkgcmVhZCB0aGUgZXJyb3IgYW5kIGFkZGVkIHRoZSBtaXNzaW5nIHF1b3RlLiJ9fX19.9f0881a1";

export const OLD_FINISHED_STATE = {
  format: 1,
  theme: "system",
  chapters: {
    ch1: {
      lessonsDone: ["l1", "l2", "l3"],
      editors: {
        l1: { code: 'place = "the corner of my block"\nprint("The crew is at", place)', answers: "" },
        l2: { code: 'name = input("What is your name? ")\nprint("Welcome to the crew,", name)', answers: "Sam" },
        c1: { code: 'name = input("Name: ")\nprint("Crew member:", name)\nprint("Status: ready")', answers: "Jordan" },
        c2: {
          code: 'name = input("Name: ")\njob = input("Job: ")\nprint(name + " is on " + job + ".")',
          answers: "Jordan\nwiring",
        },
        c3: {
          code: 'rooms = int(input("How many rooms? "))\nper_room = int(input("Lights in each room? "))\nlights = rooms * per_room\nprint("Lights to check:", lights)\nprint("Batteries needed:", lights * 2)',
          answers: "3\n4",
        },
      },
      checkpoints: {
        c1: { failedChecks: 0, lastFailedHash: null, hintsOpened: 0, solutionViewed: false, passed: true, points: 10 },
        c2: {
          failedChecks: 1,
          lastFailedHash: "9be7eb04",
          hintsOpened: 0,
          solutionViewed: false,
          passed: true,
          points: 7,
        },
        c3: {
          failedChecks: 3,
          lastFailedHash: "3a421eb4",
          hintsOpened: 2,
          solutionViewed: true,
          passed: true,
          points: 0,
        },
      },
      journal: {
        j1: "I read the error and added the missing quote.",
        j2: "I knew that input() gives text, so I used int() on the rooms.",
      },
    },
  },
};

export const OLD_FINISHED_SAVE_CODE =
  "CUR1.eyJmb3JtYXQiOjEsImNoYXB0ZXJzIjp7ImNoMSI6eyJsZXNzb25zRG9uZSI6WyJsMSIsImwyIiwibDMiXSwiZWRpdG9ycyI6eyJsMSI6eyJjb2RlIjoicGxhY2UgPSBcInRoZSBjb3JuZXIgb2YgbXkgYmxvY2tcIlxucHJpbnQoXCJUaGUgY3JldyBpcyBhdFwiLCBwbGFjZSkiLCJhbnN3ZXJzIjoiIn0sImwyIjp7ImNvZGUiOiJuYW1lID0gaW5wdXQoXCJXaGF0IGlzIHlvdXIgbmFtZT8gXCIpXG5wcmludChcIldlbGNvbWUgdG8gdGhlIGNyZXcsXCIsIG5hbWUpIiwiYW5zd2VycyI6IlNhbSJ9LCJjMSI6eyJjb2RlIjoibmFtZSA9IGlucHV0KFwiTmFtZTogXCIpXG5wcmludChcIkNyZXcgbWVtYmVyOlwiLCBuYW1lKVxucHJpbnQoXCJTdGF0dXM6IHJlYWR5XCIpIiwiYW5zd2VycyI6IkpvcmRhbiJ9LCJjMiI6eyJjb2RlIjoibmFtZSA9IGlucHV0KFwiTmFtZTogXCIpXG5qb2IgPSBpbnB1dChcIkpvYjogXCIpXG5wcmludChuYW1lICsgXCIgaXMgb24gXCIgKyBqb2IgKyBcIi5cIikiLCJhbnN3ZXJzIjoiSm9yZGFuXG53aXJpbmcifSwiYzMiOnsiY29kZSI6InJvb21zID0gaW50KGlucHV0KFwiSG93IG1hbnkgcm9vbXM_IFwiKSlcbnBlcl9yb29tID0gaW50KGlucHV0KFwiTGlnaHRzIGluIGVhY2ggcm9vbT8gXCIpKVxubGlnaHRzID0gcm9vbXMgKiBwZXJfcm9vbVxucHJpbnQoXCJMaWdodHMgdG8gY2hlY2s6XCIsIGxpZ2h0cylcbnByaW50KFwiQmF0dGVyaWVzIG5lZWRlZDpcIiwgbGlnaHRzICogMikiLCJhbnN3ZXJzIjoiM1xuNCJ9fSwiY2hlY2twb2ludHMiOnsiYzEiOnsiZmFpbGVkQ2hlY2tzIjowLCJsYXN0RmFpbGVkSGFzaCI6bnVsbCwiaGludHNPcGVuZWQiOjAsInNvbHV0aW9uVmlld2VkIjpmYWxzZSwicGFzc2VkIjp0cnVlLCJwb2ludHMiOjEwfSwiYzIiOnsiZmFpbGVkQ2hlY2tzIjoxLCJsYXN0RmFpbGVkSGFzaCI6IjliZTdlYjA0IiwiaGludHNPcGVuZWQiOjAsInNvbHV0aW9uVmlld2VkIjpmYWxzZSwicGFzc2VkIjp0cnVlLCJwb2ludHMiOjd9LCJjMyI6eyJmYWlsZWRDaGVja3MiOjMsImxhc3RGYWlsZWRIYXNoIjoiM2E0MjFlYjQiLCJoaW50c09wZW5lZCI6Miwic29sdXRpb25WaWV3ZWQiOnRydWUsInBhc3NlZCI6dHJ1ZSwicG9pbnRzIjowfX0sImpvdXJuYWwiOnsiajEiOiJJIHJlYWQgdGhlIGVycm9yIGFuZCBhZGRlZCB0aGUgbWlzc2luZyBxdW90ZS4iLCJqMiI6Ikkga25ldyB0aGF0IGlucHV0KCkgZ2l2ZXMgdGV4dCwgc28gSSB1c2VkIGludCgpIG9uIHRoZSByb29tcy4ifX19fQ.93865316";
