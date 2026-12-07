import problems, { Category, Problem } from "./__data__/Problems";

export class ProblemEndpoint {
  problems = problems;
  listOfAllProblems: Problem[] = Object.values(problems).flat();

  getRndInteger(min: number, max: number) {
    return Math.floor(Math.random() * (max - min)) + min;
  }

  getRandomProblem(category: Category): Problem {
    const list =
      category === Category.ALL
        ? this.listOfAllProblems
        : this.problems[category];
    return list[this.getRndInteger(0, list.length)];
  }
}
