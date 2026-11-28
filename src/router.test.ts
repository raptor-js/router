import { Kernel } from "@raptor-js/kernel";
import assert from "node:assert/strict";
import { test } from "node:test";
import { type Context, HttpMethod } from "@raptor-js/types";

import Route from "./route.ts";
import Router from "./router.ts";
import RouteGroup from "./route-group.ts";

const APP_URL = "http://localhost:8000";

test("test router accepts new route", async () => {
  const kernel = new Kernel();
  const router = new Router();

  const route = new Route({
    name: "test.route",
    pathname: "/test-route",
    method: HttpMethod.GET,
    handler: () => ({ success: true }),
  });

  router.add(route);

  kernel.add(router.handle);

  const response = await kernel.respond(new Request(`${APP_URL}/test-route`));

  assert.deepStrictEqual(response.status, 200);
  assert.deepStrictEqual(await response.json(), { success: true });
});

test("test router accepts new route from config", async () => {
  const kernel = new Kernel();
  const router = new Router();

  router.add({
    name: "test.route",
    pathname: "/test-route",
    method: HttpMethod.GET,
    handler: () => ({ success: true }),
  });

  kernel.add(router.handle);

  const response = await kernel.respond(new Request(`${APP_URL}/test-route`));

  assert.deepStrictEqual(response.status, 200);
  assert.deepStrictEqual(await response.json(), { success: true });
});

test("test router accepts new route from ergonomic methods", async () => {
  const kernel = new Kernel();
  const router = new Router();

  router.get("/get-route", () => ({
    success: true,
  }));

  router.post("/post-route", () => ({
    success: true,
  }));

  router.put("/put-route", () => ({
    success: true,
  }));

  router.patch("/patch-route", () => ({
    success: true,
  }));

  router.delete("/delete-route", () => ({
    success: true,
  }));

  kernel.add(router.handle);

  const getResponse = await kernel.respond(new Request(`${APP_URL}/get-route`));

  const postResponse = await kernel.respond(
    new Request(`${APP_URL}/post-route`, {
      method: "POST",
    }),
  );

  const putResponse = await kernel.respond(
    new Request(`${APP_URL}/put-route`, {
      method: "PUT",
    }),
  );

  const deleteResponse = await kernel.respond(
    new Request(`${APP_URL}/delete-route`, {
      method: "DELETE",
    }),
  );

  const patchResponse = await kernel.respond(
    new Request(`${APP_URL}/patch-route`, {
      method: "PATCH",
    }),
  );

  assert.deepStrictEqual(getResponse.status, 200);
  assert.deepStrictEqual(await getResponse.json(), { success: true });

  assert.deepStrictEqual(postResponse.status, 200);
  assert.deepStrictEqual(await postResponse.json(), { success: true });

  assert.deepStrictEqual(putResponse.status, 200);
  assert.deepStrictEqual(await putResponse.json(), { success: true });

  assert.deepStrictEqual(patchResponse.status, 200);
  assert.deepStrictEqual(await patchResponse.json(), { success: true });

  assert.deepStrictEqual(deleteResponse.status, 200);
  assert.deepStrictEqual(await deleteResponse.json(), { success: true });
});

test("test router accepts new route group from config with prefix", async () => {
  const kernel = new Kernel();
  const router = new Router();

  router.add({
    prefix: "/api",
    routes: [
      {
        name: "test.route",
        pathname: "/test-route",
        method: HttpMethod.GET,
        handler: () => ({ success: true }),
      },
    ],
  });

  kernel.add(router.handle);

  const response = await kernel.respond(
    new Request(`${APP_URL}/api/test-route`),
  );

  assert.deepStrictEqual(response.status, 200);
  assert.deepStrictEqual(await response.json(), { success: true });
});

test("test router accepts new route group from config with middleware", async () => {
  const kernel = new Kernel();
  const router = new Router();

  router.add({
    prefix: "/api",
    middleware: (context: Context, next: CallableFunction) => {
      context.response.headers.set("Content-Type", "application/hal+json");

      return next();
    },
    routes: [
      {
        name: "test.route",
        pathname: "/test-route",
        method: HttpMethod.GET,
        handler: () => ({ success: true }),
      },
    ],
  });

  kernel.add(router.handle);

  const response = await kernel.respond(
    new Request(`${APP_URL}/api/test-route`),
  );

  assert.deepStrictEqual(
    response.headers.get("Content-Type"),
    "application/hal+json",
  );
});

test("test router accepts new route group from config with multiple middleware", async () => {
  const kernel = new Kernel();
  const router = new Router();

  router.add({
    prefix: "/api",
    middleware: [
      (context: Context, next: CallableFunction) => {
        context.response.headers.set("Content-Type", "application/hal+json");

        return next();
      },
      (context: Context, next: CallableFunction) => {
        context.response.headers.set("Content-Type", "application/custom+json");

        return next();
      },
    ],
    routes: [
      {
        name: "test.route",
        pathname: "/test-route",
        method: HttpMethod.GET,
        handler: () => ({ success: true }),
      },
    ],
  });

  kernel.add(router.handle);

  const response = await kernel.respond(
    new Request(`${APP_URL}/api/test-route`),
  );

  assert.deepStrictEqual(
    response.headers.get("Content-Type"),
    "application/custom+json",
  );
});

test("test router accepts routes via constructor config", async () => {
  const kernel = new Kernel();

  const router = new Router({
    routes: [
      new Route({
        name: "test.route",
        pathname: "/test-route",
        method: HttpMethod.GET,
        handler: () => ({ success: true }),
      }),
    ],
  });

  kernel.add(router.handle);

  const response = await kernel.respond(new Request(`${APP_URL}/test-route`));

  assert.deepStrictEqual(response.status, 200);
  assert.deepStrictEqual(await response.json(), { success: true });
});

test("test router accepts route group with routes pre-loaded via config", async () => {
  const kernel = new Kernel();
  const router = new Router();

  const group = new RouteGroup({
    name: "api.",
    prefix: "/api",
    routes: [
      {
        name: "index",
        pathname: "/test-route",
        method: HttpMethod.GET,
        handler: () => ({ success: true }),
      },
    ],
  });

  router.add(group);

  kernel.add(router.handle);

  const response = await kernel.respond(
    new Request(`${APP_URL}/api/test-route`),
  );

  assert.deepStrictEqual(response.status, 200);
  assert.deepStrictEqual(await response.json(), { success: true });
});

test("test router accepts mixed array of route configs and instances", async () => {
  const kernel = new Kernel();
  const router = new Router();

  router.add([
    new Route({
      name: "test.route_1",
      pathname: "/test-route-1",
      method: HttpMethod.GET,
      handler: () => ({ route: 1 }),
    }),
    {
      name: "test.route_2",
      pathname: "/test-route-2",
      method: HttpMethod.GET,
      handler: () => ({ route: 2 }),
    },
  ]);

  kernel.add(router.handle);

  const response1 = await kernel.respond(
    new Request(`${APP_URL}/test-route-1`),
  );

  const response2 = await kernel.respond(
    new Request(`${APP_URL}/test-route-2`),
  );

  assert.deepStrictEqual(await response1.json(), { route: 1 });
  assert.deepStrictEqual(await response2.json(), { route: 2 });
});

test("test router accepts new routes", async () => {
  const kernel = new Kernel();
  const router = new Router();

  const routeOne = new Route({
    name: "test.route_1",
    pathname: "/test-route-1",
    method: HttpMethod.GET,
    handler: () => ({ route: 1 }),
  });

  const routeTwo = new Route({
    name: "test.route_2",
    pathname: "/test-route-2",
    method: HttpMethod.GET,
    handler: () => ({ route: 2 }),
  });

  router.add([routeOne, routeTwo]);

  kernel.add(router.handle);

  const response1 = await kernel.respond(
    new Request(`${APP_URL}/test-route-1`),
  );

  const response2 = await kernel.respond(
    new Request(`${APP_URL}/test-route-2`),
  );

  assert.deepStrictEqual(await response1.json(), { route: 1 });
  assert.deepStrictEqual(await response2.json(), { route: 2 });
});

test("test route influences context response", async () => {
  const kernel = new Kernel();

  const router = new Router();

  const route = new Route({
    name: "test.route",
    pathname: "/test-route",
    method: HttpMethod.GET,
    handler: () => {
      return {
        influence: true,
      };
    },
  });

  router.add(route);

  kernel.add(router.handle);

  const response = await kernel.respond(new Request(`${APP_URL}/test-route`));

  const body = await response.json();

  assert.deepStrictEqual(body, { influence: true });
});

test("test unknown route throws not found", async () => {
  const kernel = new Kernel();

  const router = new Router();

  const route = new Route({
    name: "test.route",
    pathname: "/test-route",
    method: HttpMethod.GET,
    handler: () => {
      return {
        influence: true,
      };
    },
  });

  router.add(route);

  kernel.add(router.handle);

  const response = await kernel.respond(
    new Request(`${APP_URL}/another-route`),
  );

  assert.deepStrictEqual(response.status, 404);
});

test("test context contains route params", async () => {
  const kernel = new Kernel();

  const router = new Router();

  const route = new Route({
    name: "test.route",
    pathname: "/test/:id",
    method: HttpMethod.GET,
    handler: (context: Context) => {
      context.response.headers.set("content-type", "application/json");

      return {
        id: context.request.params.id,
      };
    },
  });

  router.add(route);

  kernel.add(router.handle);

  const response = await kernel.respond(new Request(`${APP_URL}/test/1`));

  assert.deepStrictEqual(await response.json(), { id: "1" });
});

test("test static route lookup performance", async () => {
  const kernel = new Kernel();
  const router = new Router();

  const staticRoute = new Route({
    name: "static.route",
    pathname: "/static",
    method: HttpMethod.GET,
    handler: () => ({ type: "static" }),
  });

  router.add(staticRoute);

  kernel.add(router.handle);

  const response = await kernel.respond(new Request(`${APP_URL}/static`));

  assert.deepStrictEqual(await response.json(), { type: "static" });
});

test("test dynamic route with params", async () => {
  const kernel = new Kernel();
  const router = new Router();

  const dynamicRoute = new Route({
    name: "dynamic.route",
    pathname: "/users/:id/posts/:postId",
    method: HttpMethod.GET,
    handler: (context: Context) => ({
      userId: context.request.params.id,
      postId: context.request.params.postId,
    }),
  });

  router.add(dynamicRoute);

  kernel.add(router.handle);

  const response = await kernel.respond(
    new Request(`${APP_URL}/users/123/posts/456`),
  );

  assert.deepStrictEqual(await response.json(), {
    userId: "123",
    postId: "456",
  });
});

test("test route with multiple HTTP methods", async () => {
  const kernel = new Kernel();
  const router = new Router();

  const route = new Route({
    name: "multi.method",
    pathname: "/api/resource",
    method: [HttpMethod.GET, HttpMethod.POST],
    handler: (context: Context) => ({
      method: context.request.method,
    }),
  });

  router.add(route);

  kernel.add(router.handle);

  const getResponse = await kernel.respond(
    new Request(`${APP_URL}/api/resource`, { method: "GET" }),
  );

  assert.deepStrictEqual(await getResponse.json(), { method: "GET" });

  const postResponse = await kernel.respond(
    new Request(`${APP_URL}/api/resource`, { method: "POST" }),
  );

  assert.deepStrictEqual(await postResponse.json(), { method: "POST" });

  const putResponse = await kernel.respond(
    new Request(`${APP_URL}/api/resource`, { method: "PUT" }),
  );

  assert.deepStrictEqual(putResponse.status, 404);
});

test("test wildcard route", async () => {
  const kernel = new Kernel();
  const router = new Router();

  const route = new Route({
    name: "docs",
    pathname: "/wildcard/*",
    method: HttpMethod.GET,
    handler: () => ({ matched: "wildcard" }),
  });

  router.add(route);
  kernel.add(router.handle);

  const response = await kernel.respond(
    new Request(`${APP_URL}/wildcard/hello`),
  );

  assert.deepStrictEqual(await response.json(), { matched: "wildcard" });
});

test("test route middleware", async () => {
  const kernel = new Kernel();
  const router = new Router();

  const route = new Route({
    name: "docs",
    pathname: "/test",
    method: HttpMethod.GET,
    middleware: (context: Context, next: CallableFunction) => {
      context.response.headers.set("Content-Type", "application/hal+json");

      return next();
    },
    handler: () => ({
      hello: "World",
    }),
  });

  router.add(route);

  kernel.add(router.handle);

  const response = await kernel.respond(new Request(`${APP_URL}/test`));

  assert.deepStrictEqual(
    response.headers.get("Content-Type"),
    "application/hal+json",
  );
});

test("test route group without middleware", async () => {
  const kernel = new Kernel();
  const router = new Router();

  const group = new RouteGroup({
    name: "api.",
    prefix: "/api",
  });

  group.add([
    new Route({
      name: "index",
      pathname: "/",
      method: HttpMethod.GET,
      handler: () => ({ success: true }),
    }),
  ]);

  router.add(group);

  kernel.add(router.handle);

  const response = await kernel.respond(new Request(`${APP_URL}/api`));

  assert.deepStrictEqual(await response.json(), { success: true });
});

test("test route group with one middleware", async () => {
  const kernel = new Kernel();
  const router = new Router();

  const group = new RouteGroup({
    name: "api.",
    prefix: "/api",
    middleware: (context: Context, next: CallableFunction) => {
      context.response.headers.set("Content-Type", "application/hal+json");

      return next();
    },
  });

  group.add([
    new Route({
      name: "index",
      pathname: "/",
      method: HttpMethod.GET,
      handler: () => ({ success: true }),
    }),
  ]);

  router.add(group);

  kernel.add(router.handle);

  const response = await kernel.respond(new Request(`${APP_URL}/api`));

  assert.deepStrictEqual(
    response.headers.get("Content-Type"),
    "application/hal+json",
  );
});

test("test route group with multiple middleware", async () => {
  const kernel = new Kernel();
  const router = new Router();

  const group = new RouteGroup({
    name: "api.",
    prefix: "/api",
    middleware: [
      (context: Context, next: CallableFunction) => {
        context.response.headers.set("Content-Type", "application/hal+json");

        return next();
      },
      (context: Context, next: CallableFunction) => {
        context.response.headers.set("Content-Type", "application/custom+json");

        return next();
      },
    ],
  });

  group.add([
    new Route({
      name: "index",
      pathname: "/",
      method: HttpMethod.GET,
      handler: () => ({ success: true }),
    }),
  ]);

  router.add(group);

  kernel.add(router.handle);

  const response = await kernel.respond(new Request(`${APP_URL}/api`));

  assert.deepStrictEqual(
    response.headers.get("Content-Type"),
    "application/custom+json",
  );
});

test("test sibling param routes keep their own param names", async () => {
  const kernel = new Kernel();
  const router = new Router();

  router.get("/users/:id", (context: Context) => ({
    route: "user",
    params: context.request.params,
  }));

  router.get("/users/:userId/posts", (context: Context) => ({
    route: "posts",
    params: context.request.params,
  }));

  kernel.add(router.handle);

  const user = await kernel.respond(new Request(`${APP_URL}/users/5`));

  assert.deepStrictEqual(await user.json(), {
    route: "user",
    params: { id: "5" },
  });

  const posts = await kernel.respond(new Request(`${APP_URL}/users/5/posts`));

  assert.deepStrictEqual(await posts.json(), {
    route: "posts",
    params: { userId: "5" },
  });
});

test("test static route is not shadowed by an earlier param sibling", async () => {
  const kernel = new Kernel();
  const router = new Router();

  router.get("/users/:id", () => ({ route: "user" }));
  router.get("/users/:userId/posts", () => ({ route: "posts" }));
  router.get("/users/me/settings", () => ({ route: "settings" }));

  kernel.add(router.handle);

  const settings = await kernel.respond(
    new Request(`${APP_URL}/users/me/settings`),
  );

  assert.deepStrictEqual(await settings.json(), { route: "settings" });

  // "me" still falls back to the param route when the static branch fails.
  const me = await kernel.respond(new Request(`${APP_URL}/users/me`));

  assert.deepStrictEqual(await me.json(), { route: "user" });

  const mePosts = await kernel.respond(
    new Request(`${APP_URL}/users/me/posts`),
  );

  assert.deepStrictEqual(await mePosts.json(), { route: "posts" });
});

test("test params from a failed branch do not leak into the match", async () => {
  const kernel = new Kernel();
  const router = new Router();

  router.get("/files/:id/meta", (context: Context) => ({
    params: context.request.params,
  }));

  router.get("/files/*", (context: Context) => ({
    params: context.request.params,
  }));

  kernel.add(router.handle);

  const response = await kernel.respond(new Request(`${APP_URL}/files/a/b/c`));

  assert.deepStrictEqual(await response.json(), { params: {} });
});

test("test routes differing only by param name share one param node", () => {
  const router = new Router();

  router.get("/users/:id", () => ({}));
  router.get("/users/:userId/posts", () => ({}));

  const users = router.getRouteTrees().get(HttpMethod.GET)!.getRootNode()
    .children[0];

  assert.strictEqual(users.paramChild?.pathname, ":");
  assert.strictEqual(users.paramChild?.children[0].pathname, "posts");
});

test("test registering a conflicting route throws", () => {
  const router = new Router();

  router.get("/users/:id", () => ({}));

  assert.throws(
    () => router.get("/users/:userId", () => ({})),
    /Route "\/users\/:userId" conflicts with existing route "\/users\/:id"/,
  );

  router.get("/about", () => ({}));

  assert.throws(() => router.get("/about", () => ({})), /conflicts/);

  // The same path under a different method is not a conflict.
  router.post("/about", () => ({}));
});
