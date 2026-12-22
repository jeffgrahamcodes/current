// Shared test data for the save code and summary tests.
export const FINISHED_STATE = {
  format: 1,
  theme: "dark",
  chapters: {
    ch1: {
      lessonsDone: ["l1", "l2", "l3"],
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
    { id: "l3", kind: "lesson", title: "Text and numbers" },
    { id: "c1", kind: "checkpoint", title: "Sign the crew in" },
    { id: "c2", kind: "checkpoint", title: "Post the jobs" },
    { id: "c3", kind: "checkpoint", title: "Count the power" },
  ],
  journal: [
    { id: "j1", prompt: "Think about a time today when your code didn't do what you wanted. What did you try first?" },
    { id: "j2", prompt: "What did you already know that helped you today?" },
  ],
};
