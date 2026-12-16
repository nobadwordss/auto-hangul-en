#include <fcitx/addonfactory.h>
#include <fcitx/addoninstance.h>
#include <fcitx/addonmanager.h>
#include <fcitx/inputcontext.h>
#include <fcitx/inputcontextmanager.h>
#include <fcitx/inputcontextproperty.h>
#include <fcitx/inputmethodengine.h>
#include <fcitx/inputpanel.h>
#include <fcitx/instance.h>
#include <fcitx/surroundingtext.h>
#include <memory>
#include <stdexcept>
#include <string>

#include "../session.h"

namespace {

using namespace fcitx;

class State : public InputContextProperty {
public:
    explicit State(InputContext &ic) : ic_(ic), session_(session_new()) {}
    ~State() override { JS_FreeValue(js, session_); }

    void press(KeyEvent &event) {
        const KeyStates shortcuts{KeyState::Ctrl, KeyState::Alt, KeyState::Mod3, KeyState::Mod5, KeyState::Super,
                                  KeyState::Super2, KeyState::Hyper2, KeyState::Meta};
        const Key key = event.rawKey();
        const auto &context = ic_.surroundingText();
        const auto flags = ic_.capabilityFlags();
        const bool canReplace = flags.test(CapabilityFlag::SurroundingText) &&
            !flags.test(CapabilityFlag::Terminal) && context.isValid() && context.cursor() == context.anchor();
        SessionResult result = session_press(session_, key.sym(), key.states().test(KeyState::Shift),
                                             key.states().testAny(shortcuts),
                                             canReplace ? context.text().c_str() : nullptr,
                                             canReplace ? static_cast<int>(context.cursor()) : -1);
        if (result.remove)
            ic_.deleteSurroundingText(-result.remove, result.remove);
        if (*result.commit)
            ic_.commitString(result.commit);
        show(result.shown, result.hint);
        if (result.handled)
            event.filterAndAccept();
        session_result_clear(&result);
    }

    void reset() {
        session_reset(session_);
        show("");
    }

    // Terminals start with the plain keyboard: shell commands are short Latin
    // words that often spell Hangul too. The Hangul key or Ctrl+Space comes back.
    bool active(Instance *instance) {
        if (!shown_.empty()) return true;
        bool terminal = ic_.capabilityFlags().test(CapabilityFlag::Terminal);
        char *policy = session_policy(session_, ic_.program().c_str(), terminal);
        const bool off = g_str_has_prefix(policy, "off:");
        const bool automatic = g_str_has_prefix(policy, "on:");
        g_free(policy);
        if (off) {
            reset();
            return false;
        }
        if (!automatic && leaveTerminal()) {
            instance->deactivate();
            return false;
        }
        return true;
    }

    bool leaveTerminal() {
        if (terminalSeen_ || !ic_.capabilityFlags().test(CapabilityFlag::Terminal))
            return false;
        terminalSeen_ = true;
        return true;
    }

    void commit() {
        if (!shown_.empty())
            ic_.commitString(shown_);
        reset();
    }

private:
    void show(const std::string &text, const std::string &hint = "") {
        if (text.empty() && shown_.empty() && offered_.empty())
            return;
        shown_ = text;
        offered_ = hint;
        Text preedit;
        if (!text.empty()) {
            preedit.append(text, TextFormatFlag::Underline);
            preedit.setCursor(text.size());
        }
        // Fcitx commits the client preedit when the focus leaves. Set it even
        // for clients that cannot draw it and need the separate panel.
        ic_.inputPanel().reset();
        ic_.inputPanel().setClientPreedit(preedit);
        if (!ic_.capabilityFlags().test(CapabilityFlag::Preedit))
            ic_.inputPanel().setPreedit(preedit);
        if (!hint.empty())
            ic_.inputPanel().setAuxUp(Text(hint));
        ic_.updatePreedit();
        ic_.updateUserInterface(UserInterfaceComponent::InputPanel);
    }

    InputContext &ic_;
    JSValue session_;
    std::string shown_;
    std::string offered_;
    bool terminalSeen_ = false;
};

class Engine : public InputMethodEngine {
public:
    explicit Engine(Instance *instance) : instance_(instance), states_([](InputContext &ic) { return new State(ic); }) {
        if (!core_load())
            throw std::runtime_error("Auto Hangul: cannot load the typing core");
        instance->inputContextManager().registerProperty("autoHangulState", &states_);
        // A client can switch a focused field to sensitive input without a
        // focus-out or even another key. Drop both preedit and F2 history
        // before the framework changes modes or commits a pending word.
        privacy_ = instance->watchEvent(
            EventType::InputContextCapabilityAboutToChange, EventWatcherPhase::PreInputMethod,
            [this](Event &event) {
                auto &change = static_cast<CapabilityAboutToChangeEvent &>(event);
                if (change.newFlags().testAny(CapabilityFlag::PasswordOrSensitive))
                    change.inputContext()->propertyFor(&states_)->reset();
            });
    }
    ~Engine() override {
        privacy_.reset();
        states_.unregister(); // frees every session
        core_unload();
    }

    void keyEvent(const InputMethodEntry &, KeyEvent &event) override {
        InputContext *ic = event.inputContext();
        if (event.isRelease() || session_ignores(event.rawKey().sym()) ||
            ic->capabilityFlags().testAny(CapabilityFlag::PasswordOrSensitive))
            return;
        State *state = ic->propertyFor(&states_);
        if (!state->active(instance_)) return;
        if (session_password_prompt()) {
            state->reset(); // never show or send the converted password
            return;
        }
        state->press(event);
    }

    void reset(const InputMethodEntry &, InputContextEvent &event) override {
        event.inputContext()->propertyFor(&states_)->reset();
    }

    void deactivate(const InputMethodEntry &, InputContextEvent &event) override {
        State *state = event.inputContext()->propertyFor(&states_);
        if (event.type() == EventType::InputContextSwitchInputMethod &&
            !event.inputContext()->capabilityFlags().testAny(CapabilityFlag::PasswordOrSensitive))
            state->commit();
        else
            state->reset();
    }

private:
    Instance *instance_;
    FactoryFor<State> states_;
    std::unique_ptr<HandlerTableEntry<EventHandler>> privacy_;
};

class Factory : public AddonFactory {
    AddonInstance *create(AddonManager *manager) override { return new Engine(manager->instance()); }
};

} // namespace

FCITX_ADDON_FACTORY(Factory)
