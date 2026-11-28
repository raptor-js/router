import type { Middleware } from "@raptor-js/types";
import type { RouteHandler } from "./route-handler.ts";

/**
 * An individual node in the tree.
 */
export type TreeNode = {
  /**
   * The path segment for this node: a static segment, ":" for a param
   * node or "*" for a wildcard node.
   */
  pathname: string;

  /**
   * Static children, matched before the param and wildcard children.
   */
  children: TreeNode[];

  /**
   * The single param child, shared by every route with a param at this depth.
   */
  paramChild?: TreeNode;

  /**
   * The wildcard child, which matches all remaining segments.
   */
  wildcardChild?: TreeNode;

  /**
   * The handler for the route ending at this node.
   */
  handler?: RouteHandler;

  /**
   * The middleware for the route ending at this node.
   */
  middleware?: Middleware[];

  /**
   * The param names for the route ending at this node, in path order.
   */
  paramNames?: string[];

  /**
   * The pathname of the route ending at this node.
   */
  route?: string;
};
