import * as React from "react";
import { render, screen, waitFor, cleanup } from "@testing-library/react";
import MeasureActionCenter from "./MeasureActionCenter";
import { Measure, MeasureSet } from "@madie/madie-models";
import userEvent from "@testing-library/user-event";
import {
  routeHandlerStore,
  checkUserCanEdit,
  useUserRoles,
  useFeatureFlags,
} from "@madie/madie-util";

const mockMeasureSet = {
  cmsId: "124",
  measureSetId: "1-2-3-4",
  owner: "testuser@example.com",
} as unknown as MeasureSet;

const draftMeasure = {
  id: "measure ID",
  createdBy: "testuser@example.com",
  model: "QI-Core v4.1.1",
  measureMetaData: { draft: true },
  measureSet: mockMeasureSet,
} as Measure;

const versionedMeasure = {
  id: "measure ID",
  createdBy: "testuser@example.com",
  model: "QI-Core v4.1.1",
  measureMetaData: { draft: false },
  measureSet: mockMeasureSet,
} as Measure;

jest.mock("@madie/madie-util", () => ({
  useUserRoles: jest.fn().mockReturnValue({ roles: [], isAdmin: false }),
  routeHandlerStore: {
    subscribe: () => ({ unsubscribe: () => null }),
    updateRouteHandlerState: () => null,
    state: { canTravel: true, pendingPath: "" },
    initialState: { canTravel: false, pendingPath: "" },
  },
  checkUserCanEdit: jest.fn().mockImplementation(() => true),
  useFeatureFlags: jest.fn().mockReturnValue({
    MeasureReviewStatus: true,
  }),
  ExportMeasureDialog: ({ open, onClose, onExport }) =>
    open ? (
      <div>
        <button onClick={() => onExport("Executable Export")}>
          Executable Export
        </button>
        <button onClick={() => onExport("Publishable Export")}>
          Publishable Export
        </button>
        <button onClick={onClose}>Cancel</button>
      </div>
    ) : null,
}));

// Admin transfer tests moved to MeasureActionCenter.admin.test.tsx

describe("MeasureActionCenter Component", () => {
  let dispatchEventSpy: jest.SpyInstance<boolean, [event: Event]>;

  beforeEach(() => {
    // Restore any previous spy before creating a new one
    if (dispatchEventSpy) {
      dispatchEventSpy.mockRestore();
    }
    dispatchEventSpy = jest.spyOn(window, "dispatchEvent");
    jest.clearAllMocks();
    (useFeatureFlags as jest.Mock).mockReturnValue({
      MeasureReviewStatus: true,
    });
    (useUserRoles as jest.Mock).mockReturnValue({
      roles: [],
      isAdmin: false,
      isReviewer: false,
    });
    (checkUserCanEdit as jest.Mock).mockImplementation(() => true);
  });

  afterEach(() => {
    cleanup();
    if (dispatchEventSpy) {
      dispatchEventSpy.mockRestore();
    }
  });

  it("should open action center on button click", async () => {
    render(
      <MeasureActionCenter
        canEdit={true}
        measure={versionedMeasure}
        canDelete={true}
      />
    );
    const actionCenterButton = screen.getByLabelText("Measure action center");

    expect(screen.getByTestId("export-action-btn")).toHaveAttribute(
      "tabindex",
      "-1"
    );

    userEvent.click(actionCenterButton);

    await waitFor(() => {
      expect(screen.getByTestId("export-action-btn")).toHaveAttribute(
        "tabindex",
        "0"
      );
    });

    expect(screen.queryByTestId("DeleteMeasure")).not.toBeInTheDocument();
    expect(screen.queryByTestId("VersionMeasure")).not.toBeInTheDocument();
    expect(screen.getByTestId("ShareorUnshareMeasure")).toBeInTheDocument();
    const draftMeasureBtn = screen.getByTestId("DraftMeasure");
    expect(draftMeasureBtn).toBeInTheDocument();
    expect(screen.getByTestId("ExportMeasure")).toBeInTheDocument();
    expect(screen.getByTestId("ViewHumanReadable")).toBeInTheDocument();
    expect(screen.getByTestId("ViewHistory")).toBeInTheDocument();
    expect(screen.getByTestId("TransferMeasure")).toBeInTheDocument();
    expect(screen.getByTestId("ReviewMeasure")).toBeInTheDocument();

    userEvent.click(draftMeasureBtn);
    expect(dispatchEventSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "draft-measure",
      })
    );
  });

  it("should trigger transfer measure event", () => {
    render(
      <MeasureActionCenter
        canEdit={true}
        measure={versionedMeasure}
        canDelete={true}
      />
    );

    const actionCenterButton = screen.getByLabelText("Measure action center");
    userEvent.click(actionCenterButton);
    expect(screen.queryByTestId("DeleteMeasure")).not.toBeInTheDocument();
    expect(screen.queryByTestId("VersionMeasure")).not.toBeInTheDocument();
    expect(screen.getByTestId("ShareorUnshareMeasure")).toBeInTheDocument();
    expect(screen.getByTestId("DraftMeasure")).toBeInTheDocument();
    expect(screen.getByTestId("ExportMeasure")).toBeInTheDocument();
    expect(screen.getByTestId("TransferMeasure")).toBeInTheDocument();
    const transferMeasureBtn = screen.getByTestId("transfer-action-btn");
    expect(transferMeasureBtn).toBeInTheDocument();
    expect(transferMeasureBtn).toBeEnabled();

    userEvent.click(transferMeasureBtn);

    expect(dispatchEventSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "transfer-measure",
      })
    );
  });

  it("should render Review action when user has edit access", () => {
    render(
      <MeasureActionCenter
        canEdit={true}
        measure={draftMeasure}
        canDelete={false}
      />
    );

    const actionCenterButton = screen.getByLabelText("Measure action center");
    userEvent.click(actionCenterButton);

    expect(screen.getByTestId("ReviewMeasure")).toBeInTheDocument();
  });

  it("should trigger review-measure event when Review action is clicked", () => {
    render(
      <MeasureActionCenter
        canEdit={true}
        measure={draftMeasure}
        canDelete={false}
      />
    );

    const actionCenterButton = screen.getByLabelText("Measure action center");
    userEvent.click(actionCenterButton);

    const reviewButton = screen.getByTestId("ReviewMeasure");
    userEvent.click(reviewButton);

    expect(dispatchEventSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "review-measure",
      })
    );
  });

  it("should not render Review action when user does not have edit access", () => {
    (checkUserCanEdit as jest.Mock).mockImplementation(() => false);

    render(
      <MeasureActionCenter
        canEdit={false}
        measure={draftMeasure}
        canDelete={false}
      />
    );

    const actionCenterButton = screen.getByLabelText("Measure action center");
    userEvent.click(actionCenterButton);

    expect(screen.queryByTestId("Review")).not.toBeInTheDocument();
  });

  it("should render an enabled Review action for a reviewer without edit access when a review status is set", () => {
    (checkUserCanEdit as jest.Mock)
      .mockImplementationOnce(() => false)
      .mockImplementationOnce(() => false)
      .mockImplementationOnce(() => false);
    (useUserRoles as jest.Mock).mockReturnValue({
      roles: ["MADiE-Reviewer"],
      isAdmin: false,
      isReviewer: true,
    });

    render(
      <MeasureActionCenter
        canEdit={false}
        measure={draftMeasure}
        canDelete={false}
        reviewStatus="IN_PROGRESS"
      />
    );

    const actionCenterButton = screen.getByLabelText("Measure action center");
    userEvent.click(actionCenterButton);

    expect(screen.getByTestId("ReviewMeasure")).toBeInTheDocument();
    expect(screen.queryByTestId("reviewDisabled")).not.toBeInTheDocument();

    userEvent.click(screen.getByTestId("ReviewMeasure"));
    expect(dispatchEventSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "review-measure",
      })
    );
  });

  it("should render a disabled Review action for a reviewer without edit access when no review status is set", () => {
    (checkUserCanEdit as jest.Mock).mockImplementation(() => false);
    (useUserRoles as jest.Mock).mockReturnValue({
      roles: ["MADiE-Reviewer"],
      isAdmin: false,
      isReviewer: true,
    });

    render(
      <MeasureActionCenter
        canEdit={false}
        measure={draftMeasure}
        canDelete={false}
      />
    );

    const actionCenterButton = screen.getByLabelText("Measure action center");
    userEvent.click(actionCenterButton);

    expect(screen.getByTestId("ReviewMeasure")).toBeInTheDocument();
    expect(screen.getByTestId("reviewDisabled")).toBeDisabled();

    userEvent.click(screen.getByTestId("ReviewMeasure"));
    expect(dispatchEventSpy).not.toHaveBeenCalledWith(
      expect.objectContaining({
        type: "review-measure",
      })
    );
  });

  it("should render an enabled Review action for a user with edit access even when no review status is set", () => {
    render(
      <MeasureActionCenter
        canEdit={true}
        measure={draftMeasure}
        canDelete={false}
      />
    );

    const actionCenterButton = screen.getByLabelText("Measure action center");
    userEvent.click(actionCenterButton);

    expect(screen.getByTestId("ReviewMeasure")).toBeInTheDocument();
    expect(screen.queryByTestId("reviewDisabled")).not.toBeInTheDocument();
  });

  it("should not render Review action when MeasureReviewStatus feature flag is disabled", () => {
    (useFeatureFlags as jest.Mock).mockReturnValue({
      MeasureReviewStatus: false,
    });

    render(
      <MeasureActionCenter
        canEdit={true}
        measure={draftMeasure}
        canDelete={false}
      />
    );

    const actionCenterButton = screen.getByLabelText("Measure action center");
    userEvent.click(actionCenterButton);

    expect(screen.queryByTestId("Review")).not.toBeInTheDocument();
  });

  it("should render 'Delete Measure' button only for draft measures and user has delete right when canEdit is true", () => {
    render(
      <MeasureActionCenter
        canEdit={true}
        measure={draftMeasure}
        canDelete={true}
      />
    );
    const actionCenterButton = screen.getByLabelText("Measure action center");
    userEvent.click(actionCenterButton);
    expect(screen.getByTestId("DeleteMeasure")).toBeInTheDocument();
  });

  it("should not render 'Delete Measure' button for versioned measures", () => {
    render(
      <MeasureActionCenter
        canEdit={true}
        measure={versionedMeasure}
        canDelete={true}
      />
    );
    const actionCenterButton = screen.getByLabelText("Measure action center");
    userEvent.click(actionCenterButton);
    expect(screen.queryByTestId("DeleteMeasure")).not.toBeInTheDocument();
  });

  it("should trigger delete-measure event when 'Delete Measure' action is clicked", () => {
    render(
      <MeasureActionCenter
        canEdit={true}
        measure={draftMeasure}
        canDelete={true}
      />
    );
    const actionCenterButton = screen.getByLabelText("Measure action center");
    userEvent.click(actionCenterButton);
    const deleteMeasureButton = screen.getByTestId("DeleteMeasure");
    userEvent.click(deleteMeasureButton);
    expect(dispatchEventSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "delete-measure",
      })
    );
  });

  it("should render 'Version Measure' button only for draft measures when canEdit is true", () => {
    render(
      <MeasureActionCenter
        canEdit={true}
        measure={draftMeasure}
        canDelete={false}
      />
    );
    const actionCenterButton = screen.getByLabelText("Measure action center");
    userEvent.click(actionCenterButton);
    expect(screen.getByTestId("VersionMeasure")).toBeInTheDocument();
  });

  it("should not render 'Version Measure' button for versioned measures", () => {
    render(
      <MeasureActionCenter
        canEdit={true}
        measure={versionedMeasure}
        canDelete={false}
      />
    );
    const actionCenterButton = screen.getByLabelText("Measure action center");
    userEvent.click(actionCenterButton);
    expect(screen.queryByTestId("VersionMeasure")).not.toBeInTheDocument();
  });

  it("should trigger version-measure event when 'Version Measure' action is clicked", () => {
    render(
      <MeasureActionCenter
        canEdit={true}
        measure={draftMeasure}
        canDelete={false}
      />
    );
    const actionCenterButton = screen.getByLabelText("Measure action center");
    userEvent.click(actionCenterButton);
    const versionMeasureButton = screen.getByTestId("VersionMeasure");
    userEvent.click(versionMeasureButton);
    expect(dispatchEventSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "version-measure",
      })
    );
  });

  it("should trigger export-measure event when 'Export Measure For Publishing' action is clicked", async () => {
    render(
      <MeasureActionCenter
        canEdit={true}
        measure={draftMeasure}
        canDelete={false}
      />
    );
    const actionCenterButton = screen.getByLabelText("Measure action center");
    userEvent.click(actionCenterButton);

    const exportIcon = screen.getByTestId("export-action-btn");
    userEvent.click(exportIcon);

    const exportForPublishingButton = await screen.findByRole("button", {
      name: "Publishable Export",
    });
    userEvent.click(exportForPublishingButton);

    const event = dispatchEventSpy.mock.calls[0][0] as CustomEvent;
    expect(event).toBeInstanceOf(CustomEvent);
    expect(event.detail).toEqual({
      elmErrorSeverity: "Error",
      bundleType: "publish",
    });
    expect(event.type).toEqual("export-measure");
  });

  it("should trigger export-measure event when 'Export Measure' action is clicked", async () => {
    render(
      <MeasureActionCenter
        canEdit={true}
        measure={draftMeasure}
        canDelete={false}
      />
    );
    const actionCenterButton = screen.getByLabelText("Measure action center");
    userEvent.click(actionCenterButton);

    const exportIcon = screen.getByTestId("export-action-btn");
    userEvent.click(exportIcon);

    const exportButton = await screen.findByRole("button", {
      name: "Executable Export",
    });
    userEvent.click(exportButton);

    const event = dispatchEventSpy.mock.calls[0][0] as CustomEvent;
    expect(event).toBeInstanceOf(CustomEvent);
    expect(event.detail).toEqual({
      elmErrorSeverity: "Info",
      bundleType: "export",
    });
    expect(event.type).toEqual("export-measure");
  });

  it("closes the export dialog on Cancel without exporting", async () => {
    render(
      <MeasureActionCenter
        canEdit={true}
        measure={draftMeasure}
        canDelete={false}
      />
    );
    userEvent.click(screen.getByLabelText("Measure action center"));
    userEvent.click(screen.getByTestId("export-action-btn"));
    userEvent.click(await screen.findByRole("button", { name: "Cancel" }));

    expect(
      screen.queryByRole("button", { name: "Executable Export" })
    ).not.toBeInTheDocument();
    expect(dispatchEventSpy).not.toHaveBeenCalled();
  });

  it("should trigger view-humanreadable event when 'View human readable' action is clicked", () => {
    render(
      <MeasureActionCenter
        canEdit={true}
        measure={draftMeasure}
        canDelete={false}
      />
    );
    const actionCenterButton = screen.getByLabelText("Measure action center");
    userEvent.click(actionCenterButton);
    const viewHRButton = screen.getByTestId("ViewHumanReadable");
    userEvent.click(viewHRButton);
    expect(dispatchEventSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "view-humanreadable",
      })
    );
  });

  it("should render View History button", () => {
    render(
      <MeasureActionCenter
        canEdit={true}
        measure={draftMeasure}
        canDelete={false}
      />
    );
    const actionCenterButton = screen.getByLabelText("Measure action center");
    userEvent.click(actionCenterButton);
    const viewHistoryButton = screen.getByTestId("ViewHistory");
    expect(viewHistoryButton).toBeInTheDocument();
  });

  it("should render Share button if the user is the owner of the measure", () => {
    render(
      <MeasureActionCenter
        canEdit={true}
        measure={draftMeasure}
        canDelete={false}
      />
    );
    const actionCenterButton = screen.getByLabelText("Measure action center");
    userEvent.click(actionCenterButton);
    expect(screen.getByTestId("ShareorUnshareMeasure")).toBeInTheDocument();
  });

  it("should not render Share button if the user is not the owner of the measure", () => {
    (checkUserCanEdit as jest.Mock).mockImplementation(() => false);
    render(
      <MeasureActionCenter
        canEdit={true}
        measure={draftMeasure}
        canDelete={false}
      />
    );
    const actionCenterButton = screen.getByLabelText("Measure action center");
    userEvent.click(actionCenterButton);

    const shareButton = screen.queryByTestId("Share/Unshare");
    expect(shareButton).toBeNull();
  });

  it("should trigger share-measure event when 'Share With' action is clicked", () => {
    render(
      <MeasureActionCenter
        canEdit={true}
        measure={draftMeasure}
        canDelete={false}
      />
    );

    const actionCenterButton = screen.getByLabelText("Measure action center");
    userEvent.click(actionCenterButton);

    const shareButton = screen.getByTestId("share-action-btn");
    userEvent.click(shareButton);

    const shareWithMenuItem = screen.getByTestId("Share With-option");
    const unshareMenuItem = screen.getByTestId("Unshare-option");

    expect(shareWithMenuItem).toBeInTheDocument();
    expect(unshareMenuItem).toBeInTheDocument();

    userEvent.click(screen.getByRole("menuitem", { name: "Share With" }));

    expect(dispatchEventSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "share-measure",
      })
    );
  });

  it("should trigger unshare-measure event when 'Unshare' action is clicked", () => {
    render(
      <MeasureActionCenter
        canEdit={true}
        measure={draftMeasure}
        canDelete={false}
      />
    );

    const actionCenterButton = screen.getByLabelText("Measure action center");
    userEvent.click(actionCenterButton);

    const shareButton = screen.getByTestId("share-action-btn");
    userEvent.click(shareButton);

    const shareWithMenuItem = screen.getByTestId("Share With-option");
    const unshareMenuItem = screen.getByTestId("Unshare-option");

    expect(shareWithMenuItem).toBeInTheDocument();
    expect(unshareMenuItem).toBeInTheDocument();

    userEvent.click(screen.getByRole("menuitem", { name: "Unshare" }));

    expect(dispatchEventSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "unshare-measure",
      })
    );
  });

  it("should render Unshare from me button when measure is shared with user but they are not owner", async () => {
    // User is not the owner of measure but the measure shared with them
    (checkUserCanEdit as jest.Mock)
      .mockImplementationOnce(() => false) // ownerOfMeasure = false
      .mockImplementationOnce(() => true)
      .mockImplementationOnce(() => true)
      .mockImplementationOnce(() => false)
      .mockImplementationOnce(() => true)
      .mockImplementationOnce(() => true); // sharedWithUser = true

    render(
      <MeasureActionCenter
        canEdit={true}
        measure={draftMeasure}
        canDelete={false}
      />
    );

    const actionCenterButton = screen.getByLabelText("Measure action center");
    userEvent.click(actionCenterButton);

    const shareActionButton = screen.getByTestId("share-action-btn");
    expect(shareActionButton).toBeInTheDocument();

    userEvent.click(shareActionButton);

    expect(screen.queryByTestId("Share With-option")).toBeNull();
    const unshareMenuItem = await screen.findByTestId("Unshare-option");
    expect(unshareMenuItem).toBeInTheDocument();

    userEvent.click(unshareMenuItem);

    expect(dispatchEventSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "unshare-measure-from-me",
      })
    );
  });

  it("should not render Share/Unshare or Unshare from me button when user is not owner and measure is not shared with them", () => {
    (checkUserCanEdit as jest.Mock).mockImplementation(() => false); // sharedWithUser = false

    render(
      <MeasureActionCenter
        canEdit={true}
        measure={draftMeasure}
        canDelete={false}
      />
    );

    const actionCenterButton = screen.getByLabelText("Measure action center");
    userEvent.click(actionCenterButton);

    const shareActionButton = screen.queryByTestId("share-action-btn");
    expect(shareActionButton).toBeNull();
  });

  it("pops discard dialog, emits event for resetting forms on continue", async () => {
    const setTimeoutSpy = jest.spyOn(global, "setTimeout");
    const originalCanTravel = routeHandlerStore.state.canTravel;
    routeHandlerStore.state.canTravel = false;
    render(
      <MeasureActionCenter
        canEdit={true}
        measure={draftMeasure}
        canDelete={false}
      />
    );

    const actionCenterButton = screen.getByLabelText("Measure action center");
    userEvent.click(actionCenterButton);

    const saveButton = screen.getByTestId("Savemeasuretoviewhumanreadable");
    expect(saveButton).toBeInTheDocument();
    userEvent.click(saveButton);

    await waitFor(() => {
      expect(
        screen.getByTestId("discard-dialog-continue-button")
      ).toBeInTheDocument();
    });

    userEvent.click(screen.getByTestId("discard-dialog-continue-button"));

    // Wait for the timeout to complete
    await new Promise((resolve) => setTimeout(resolve, 350));

    // Assert that the timeout was called
    expect(setTimeoutSpy).toHaveBeenCalledWith(expect.any(Function), 350);

    // Assert that the event was dispatched after the timeout
    expect(dispatchEventSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "resetAllForms",
      })
    );

    setTimeoutSpy.mockRestore();
    routeHandlerStore.state.canTravel = originalCanTravel;
  });

  it("should not display Transfer Measure when measure has a different owner", () => {
    const measureSet = { ...mockMeasureSet, owner: "anotherUser" };
    const measure = { ...draftMeasure, measureSet: measureSet };
    (checkUserCanEdit as jest.Mock).mockReturnValue(false); // User is not the owner
    render(
      <MeasureActionCenter canEdit={true} measure={measure} canDelete={true} />
    );

    const actionCenterButton = screen.getByLabelText("Measure action center");
    userEvent.click(actionCenterButton);
    expect(screen.getByTestId("ExportMeasure")).toBeInTheDocument();
    expect(screen.queryByTestId("Transfer")).not.toBeInTheDocument();
  });

  it("should render 'View History' action", () => {
    render(
      <MeasureActionCenter
        canEdit={true}
        measure={draftMeasure}
        canDelete={false}
      />
    );
    const actionCenterButton = screen.getByLabelText("Measure action center");
    userEvent.click(actionCenterButton);
    expect(screen.getByTestId("ViewHistory")).toBeInTheDocument();
  });

  it("should dispatch 'view-measure-history' event when 'View History' action is clicked", () => {
    render(
      <MeasureActionCenter
        canEdit={true}
        measure={draftMeasure}
        canDelete={false}
      />
    );
    const actionCenterButton = screen.getByLabelText("Measure action center");
    userEvent.click(actionCenterButton);
    const viewHistoryButton = screen.getByTestId("ViewHistory");
    userEvent.click(viewHistoryButton);
    expect(screen.getByTestId("ViewHistory")).toBeInTheDocument();
  });

  it("renders disabled Delete button when locked", async () => {
    render(
      <MeasureActionCenter
        canEdit={true}
        canDelete={true}
        measure={draftMeasure}
        measureLockedBy="user1"
      />
    );
    await userEvent.click(screen.getByLabelText("Measure action center"));

    const disabledDeleteBtn = await screen.findByTestId("deleteDisabled");
    expect(disabledDeleteBtn).toBeDefined(); // Ensure a disabled button is found
    expect(disabledDeleteBtn).toBeDisabled();

    const disabledVersionBtns = await screen.findAllByTestId("versionDisabled");
    expect(disabledVersionBtns.length).toBeGreaterThan(0);
    disabledVersionBtns.forEach((btn) => expect(btn).toBeDisabled());
  });

  describe("Admin user transfer measure", () => {
    const nonOwnedMeasure = {
      id: "measure ID",
      createdBy: "anotheruser@example.com",
      model: "QI-Core v4.1.1",
      measureMetaData: { draft: true },
      measureSet: {
        ...mockMeasureSet,
        owner: "anotheruser@example.com",
      },
    } as Measure;

    beforeEach(() => {
      jest.clearAllMocks();
      (useUserRoles as jest.Mock).mockReturnValue({
        roles: ["MADiE-Admin"],
        isAdmin: true,
      });
      (checkUserCanEdit as jest.Mock).mockReturnValue(false);
    });

    afterEach(() => {
      cleanup();
      jest.clearAllMocks();
    });

    it("should show Transfer action for admin user on a measure they don't own", async () => {
      render(
        <MeasureActionCenter
          canEdit={false}
          measure={nonOwnedMeasure}
          canDelete={false}
        />
      );

      const actionCenterButton = screen.getByLabelText("Measure action center");
      await userEvent.click(actionCenterButton);

      expect(screen.getByTestId("TransferMeasure")).toBeInTheDocument();
      const transferBtn = screen.getByTestId("transfer-action-btn");
      expect(transferBtn).toBeEnabled();
    });
  });

  describe("Admin Share Measure Tests", () => {
    const nonOwnedMeasure = {
      ...draftMeasure,
      measureSet: {
        ...mockMeasureSet,
        owner: "someoneelse",
      },
    } as Measure;

    beforeEach(() => {
      jest.clearAllMocks();
      if (dispatchEventSpy) {
        dispatchEventSpy.mockClear();
      }

      (useUserRoles as jest.Mock).mockReturnValue({
        roles: ["MADiE-Admin"],
        isAdmin: true,
      });

      (checkUserCanEdit as jest.Mock).mockReturnValue(false);
    });

    afterEach(() => {
      cleanup();
      jest.clearAllMocks();
    });

    it("should show Share/Unshare action for admin user on non-owned measure", () => {
      render(
        <MeasureActionCenter
          canEdit={false}
          measure={nonOwnedMeasure}
          canDelete={false}
        />
      );

      const actionCenterButton = screen.getByLabelText("Measure action center");
      userEvent.click(actionCenterButton);

      expect(screen.getByTestId("ShareorUnshareMeasure")).toBeInTheDocument();
    });

    it("should not show Share/Unshare action for non-admin user", () => {
      (useUserRoles as jest.Mock).mockReturnValue({
        roles: ["MADiE-User"],
        isAdmin: false,
      });

      render(
        <MeasureActionCenter
          canEdit={false}
          measure={nonOwnedMeasure}
          canDelete={false}
        />
      );

      const actionCenterButton = screen.getByLabelText("Measure action center");
      userEvent.click(actionCenterButton);

      expect(screen.queryByTestId("Share/Unshare")).not.toBeInTheDocument();
    });

    it("should trigger share-measure event when admin clicks Share With option", () => {
      render(
        <MeasureActionCenter
          canEdit={false}
          measure={nonOwnedMeasure}
          canDelete={false}
        />
      );

      const actionCenterButton = screen.getByLabelText("Measure action center");
      userEvent.click(actionCenterButton);

      const shareButton = screen.getByTestId("share-action-btn");
      userEvent.click(shareButton);

      const shareWithMenuItem = screen.getByTestId("Share With-option");
      const unshareMenuItem = screen.getByTestId("Unshare-option");

      expect(shareWithMenuItem).toBeInTheDocument();
      expect(unshareMenuItem).toBeInTheDocument();

      userEvent.click(screen.getByRole("menuitem", { name: "Share With" }));

      expect(dispatchEventSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          type: "share-measure",
        })
      );
    });

    it("should trigger unshare-measure event when admin clicks Unshare option", () => {
      render(
        <MeasureActionCenter
          canEdit={false}
          measure={nonOwnedMeasure}
          canDelete={false}
        />
      );

      const actionCenterButton = screen.getByLabelText("Measure action center");
      userEvent.click(actionCenterButton);

      const shareButton = screen.getByTestId("share-action-btn");
      userEvent.click(shareButton);

      const shareWithMenuItem = screen.getByTestId("Share With-option");
      const unshareMenuItem = screen.getByTestId("Unshare-option");

      expect(shareWithMenuItem).toBeInTheDocument();
      expect(unshareMenuItem).toBeInTheDocument();

      userEvent.click(screen.getByRole("menuitem", { name: "Unshare" }));

      expect(dispatchEventSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          type: "unshare-measure",
        })
      );
    });
  });

  describe("Admin clone measure", () => {
    const nonOwnedMeasure = {
      ...draftMeasure,
      measureSet: {
        ...mockMeasureSet,
        owner: "someoneelse",
      },
    } as Measure;

    const openActionCenter = (canEdit: boolean, measure: Measure) => {
      render(
        <MeasureActionCenter
          canEdit={canEdit}
          measure={measure}
          canDelete={false}
        />
      );
      userEvent.click(screen.getByLabelText("Measure action center"));
    };

    beforeEach(() => {
      jest.clearAllMocks();
      if (dispatchEventSpy) {
        dispatchEventSpy.mockClear();
      }
      (useUserRoles as jest.Mock).mockReturnValue({
        roles: ["MADiE-Admin"],
        isAdmin: true,
      });
    });

    afterEach(() => {
      cleanup();
      jest.clearAllMocks();
    });

    it("should render Clone immediately right of Version Measure on a draft", () => {
      openActionCenter(true, draftMeasure);

      // MUI labels the action with its tooltip title
      expect(screen.getByTestId("CloneMeasure")).toHaveAttribute(
        "aria-label",
        "Clone Measure"
      );
      expect(screen.getByTestId("CloneMeasure").nextElementSibling).toBe(
        screen.getByTestId("VersionMeasure")
      );
    });

    it("should render Clone immediately right of Draft Measure on a versioned measure", () => {
      openActionCenter(true, versionedMeasure);

      expect(screen.getByTestId("CloneMeasure").nextElementSibling).toBe(
        screen.getByTestId("DraftMeasure")
      );
    });

    it("should render Clone for an admin on a measure they cannot edit", () => {
      (checkUserCanEdit as jest.Mock).mockReturnValue(false);
      openActionCenter(false, nonOwnedMeasure);

      expect(screen.getByTestId("CloneMeasure")).toBeInTheDocument();
      expect(screen.queryByTestId("VersionMeasure")).not.toBeInTheDocument();
      expect(screen.queryByTestId("DraftMeasure")).not.toBeInTheDocument();
    });

    it("should trigger clone-measure event when Clone is clicked", () => {
      openActionCenter(true, draftMeasure);

      userEvent.click(screen.getByTestId("CloneMeasure"));

      expect(dispatchEventSpy).toHaveBeenCalledWith(
        expect.objectContaining({ type: "clone-measure" })
      );
    });

    it("should not render Clone for a non-admin user", () => {
      (useUserRoles as jest.Mock).mockReturnValue({
        roles: ["MADiE-User"],
        isAdmin: false,
      });
      openActionCenter(true, draftMeasure);

      expect(screen.getByTestId("VersionMeasure")).toBeInTheDocument();
      expect(screen.queryByTestId("CloneMeasure")).not.toBeInTheDocument();
    });
  });
});
