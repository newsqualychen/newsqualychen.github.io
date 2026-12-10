export const initActionDelegation = (api) => {
  if (document.documentElement.dataset.nebulaActions === "true") return;
  document.documentElement.dataset.nebulaActions = "true";

  const dispatch = (event) => {
    if (!(event.target instanceof Element)) return;
    const element = event.target.closest("[data-nebula-action]");
    if (!element) return;
    const action = api[element.dataset.nebulaAction];
    if (typeof action !== "function") return;

    if (element.dataset.nebulaPrevent === "true") event.preventDefault();
    if (element.dataset.nebulaStop === "true") event.stopPropagation();

    let argument;
    if (element.dataset.nebulaTarget) argument = element.dataset.nebulaTarget;
    else if (element.dataset.nebulaUrl) argument = element.dataset.nebulaUrl;
    else if (element.dataset.nebulaValue) argument = element.dataset.nebulaValue;
    else if (element.dataset.nebulaEvent === "true") argument = event;

    action.call(api, argument, event, element);
  };

  document.addEventListener("click", dispatch);
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    if (!(event.target instanceof Element)) return;
    const element = event.target.closest("[data-nebula-action]");
    if (!element || /^(A|BUTTON|INPUT)$/.test(element.tagName)) return;
    event.preventDefault();
    element.click();
  });

  document.addEventListener("error", (event) => {
    const element = event.target;
    if (!(element instanceof Element)) return;
    if (element.matches("[data-nebula-hide-ads]")) {
      document
        .querySelectorAll(".google-ads-warp")
        .forEach((item) => { item.style.display = "none"; });
    }
    const fallback = element.dataset.nebulaFallback;
    if (fallback && element.getAttribute("src") !== fallback) {
      element.removeAttribute("data-nebula-fallback");
      element.setAttribute("src", fallback);
    }
  }, true);
};
