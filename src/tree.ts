import type Route from "./route.ts";
import type { Middleware } from "@raptor-js/types";
import type { TreeNode } from "./interfaces/tree-node.ts";
import type { TreeMatchResult } from "./interfaces/tree-match-result.ts";

/**
 * A radix-style route tree. Each depth has static children, at most one
 * param child and at most one wildcard child. Param names are stored on the
 * route's final node, so routes sharing a param position keep their own
 * names. Matching prefers static, then param, then wildcard, and backtracks
 * when a branch fails.
 */
export default class Tree {
  /**
   * The root node of the tree.
   */
  private root: TreeNode = {
    pathname: "",
    children: [],
  };

  /**
   * Get the root tree node.
   *
   * @returns The root tree node.
   */
  public getRootNode(): TreeNode {
    return this.root;
  }

  /**
   * Add a route to the tree.
   *
   * @param route The route to add to the tree.
   * @throws If a route with the same shape is already registered.
   */
  public add(route: Route) {
    let node = this.root;

    const pathname = route.config.pathname;

    const segments = pathname.split("/").filter((s) => s);

    const paramNames: string[] = [];

    for (const segment of segments) {
      if (segment.startsWith(":")) {
        paramNames.push(segment.slice(1));

        node.paramChild ??= { pathname: ":", children: [] };

        node = node.paramChild;

        continue;
      }

      if (segment === "*") {
        node.wildcardChild ??= { pathname: "*", children: [] };

        node = node.wildcardChild;

        continue;
      }

      let child = node.children.find((c) => c.pathname === segment);

      if (!child) {
        child = { pathname: segment, children: [] };

        node.children.push(child);
      }

      node = child;
    }

    if (node.handler) {
      throw new Error(
        `Route "${pathname}" conflicts with existing route "${node.route}".`,
      );
    }

    node.handler = route.config.handler;

    node.middleware = this.normaliseMiddleware(route.config.middleware);

    node.paramNames = paramNames;

    node.route = pathname;
  }

  /**
   * Match a tree node by path.
   *
   * @param path The path to match against tree nodes.
   * @returns The matched handler, middleware and params, or null.
   */
  public match(path: string): TreeMatchResult | null {
    const segments = path.split("/").filter((s) => s);

    const values: string[] = [];

    const node = this.matchNode(this.root, segments, 0, values);

    if (!node?.handler) {
      return null;
    }

    const params: Record<string, string> = {};

    node.paramNames?.forEach((name, index) => {
      params[name] = values[index];
    });

    return {
      handler: node.handler,
      middleware: node.middleware,
      params,
    };
  }

  /**
   * Find the node with a handler for the remaining segments, trying the
   * static child, then the param child, then the wildcard child, and
   * backtracking when a branch fails.
   *
   * @param node The node whose children are matched.
   * @param segments The path segments.
   * @param index The index of the segment to match.
   * @param values The param values captured on the current branch.
   * @returns The matched node, or null if no branch matches.
   */
  private matchNode(
    node: TreeNode,
    segments: string[],
    index: number,
    values: string[],
  ): TreeNode | null {
    if (index === segments.length) {
      return node.handler ? node : null;
    }

    const segment = segments[index];

    const child = node.children.find((c) => c.pathname === segment);

    if (child) {
      const found = this.matchNode(child, segments, index + 1, values);

      if (found) {
        return found;
      }
    }

    if (node.paramChild) {
      values.push(segment);

      const found = this.matchNode(
        node.paramChild,
        segments,
        index + 1,
        values,
      );

      if (found) {
        return found;
      }

      values.pop();
    }

    if (node.wildcardChild?.handler) {
      return node.wildcardChild;
    }

    return null;
  }

  /**
   * Normalise middleware by converting to an array regardless.
   *
   * @param middleware One or more middleware.
   *
   * @returns An array of defined middleware.
   */
  private normaliseMiddleware(
    middleware?: Middleware | Middleware[],
  ): Middleware[] | undefined {
    return !middleware
      ? []
      : Array.isArray(middleware)
        ? middleware
        : [middleware];
  }
}
