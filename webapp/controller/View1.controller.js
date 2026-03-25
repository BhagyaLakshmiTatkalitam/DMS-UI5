sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/m/MessageToast",
    "sap/ui/core/util/File",
    "sap/m/MessageBox"
], function (Controller, JSONModel, MessageToast, File, MessageBox) {
    "use strict";

    return Controller.extend("dmscmisui5.controller.View1", {

        onInit: function () {

            // JSON model for table binding
            const oJsonModel = new JSONModel({
                documents: []
            });

            this.getView().setModel(oJsonModel);
            this._currentFolderId = "47zhStzVozjspPzkj6dhxghaKdgIlbtDS4wqPia7AxE";

            // Load documents on start
            this.loadDocuments();
        },
        getBaseURL: function () {
            return sap.ui.require.toUrl("dmscmisui5");
        },


        // Store selected file
        // onFileChange: function (oEvent) {
        //     this._file = oEvent.getParameter("files")[0];
        // },

        onFileChange: function (oEvent) {
            this._files = oEvent.getParameter("files");
        },

        onItemPress: function (oEvent) {

            const oRow = oEvent.getSource().getBindingContext().getObject();

            const objectType = oRow.object.properties["cmis:objectTypeId"].value;

            const objectId = oRow.object.properties["cmis:objectId"].value;

            // check if folder
            if (objectType === "cmis:folder") {

                this._currentFolderId = objectId;

                this.loadDocuments();

            }

        },

        loadDocuments: async function () {

            try {

                const oModel = this.getOwnerComponent().getModel();

                const oAction = oModel.bindContext("/getDocuments(...)");

                // oAction.setParameter("objectId", "47zhStzVozjspPzkj6dhxghaKdgIlbtDS4wqPia7AxE");
                oAction.setParameter("objectId", this._currentFolderId);
                await oAction.execute();

                const oResult = oAction.getBoundContext().getObject();
                console.log("results", oResult);

                this.getView().getModel().setProperty("/documents", oResult.value[0].objects || []);

            } catch (error) {
                MessageBox.error("Failed to load documents");
                console.error(error);
            }
        },


        // onUpload: function () {

        //     if (!this._file) {
        //         sap.m.MessageToast.show("Please select a file first");
        //         return;
        //     }

        //     const reader = new FileReader();

        //     reader.onload = async (e) => {

        //         const base64 = e.target.result.split(",")[1];

        //         try {

        //             const oModel = this.getOwnerComponent().getModel();
        //             const oAction = oModel.bindContext("/uploadDocument(...)");

        //             oAction.setParameter("objectId", "47zhStzVozjspPzkj6dhxghaKdgIlbtDS4wqPia7AxE");
        //             oAction.setParameter("fileName", this._file.name);
        //             oAction.setParameter("content", base64);  // ✅ only defined params

        //             await oAction.execute();

        //             sap.m.MessageToast.show("File uploaded successfully");

        //             this._file = null;
        //             this.byId("fileUploader").clear();

        //             this.loadDocuments();

        //         } catch (error) {
        //             console.error("Upload error:", error);
        //             sap.m.MessageBox.error("Upload failed");
        //         }
        //     };

        //     reader.readAsDataURL(this._file);
        // },




        // onDownload: function (oEvent) {
        //     const oRow = oEvent.getSource().getBindingContext().getObject();

        //     // Extract ID
        //     const objectId = oRow.object.properties["cmis:objectId"].value;

        //     const oModel = this.getOwnerComponent().getModel();
        //     const serviceUrl = oModel.getServiceUrl();

        //     // Adjustment: encodeURIComponent handles special characters in the ID
        //     const url = serviceUrl + "downloadDocument(objectId='" + encodeURIComponent(objectId) + "')";

        //     // Open in new tab triggers the browser download
        //     window.open(url, "_blank");
        // }
        onUpload: function () {

            if (!this._files || this._files.length === 0) {
                sap.m.MessageToast.show("Please select files first");
                return;
            }

            const oModel = this.getOwnerComponent().getModel();

            Array.from(this._files).forEach((file) => {

                const reader = new FileReader();

                reader.onload = async (e) => {

                    const base64 = e.target.result.split(",")[1];

                    try {

                        const oAction = oModel.bindContext("/uploadDocument(...)");

                        oAction.setParameter("objectId", this._currentFolderId);
                        oAction.setParameter("fileName", file.name);
                        oAction.setParameter("content", base64);

                        await oAction.execute();
                        

                        console.log(file.name + " uploaded");
                        // this.loadDocuments();

                    } catch (error) {

                        console.error("Upload failed for", file.name, error);

                    }

                };

                reader.readAsDataURL(file);

            });

            sap.m.MessageToast.show("Uploading files...");

            this.byId("fileUploader").clear();
            this._files = [];
            // window.location.reload();
            setTimeout(() => {
                this.loadDocuments();
            }, 2000);
        },
        onDownload: function (oEvent) {

            const oRow = oEvent.getSource().getBindingContext().getObject();

            const objectId = oRow.object.properties["cmis:objectId"].value;
            const oModel = this.getOwnerComponent().getModel();
            const serviceUrl = oModel.getServiceUrl();
            const url = serviceUrl + "downloadDocument";


            $.ajax({
                url: url,
                method: "POST",
                contentType: "application/json",
                data: JSON.stringify({
                    objectId: objectId
                }),

                xhrFields: {
                    responseType: "blob"
                },

                success: function (data, status, xhr) {

                    let filename = "download";

                    const disposition = xhr.getResponseHeader("Content-Disposition");

                    if (disposition && disposition.indexOf("filename=") !== -1) {
                        filename = disposition.split("filename=")[1].replace(/"/g, "");
                    }

                    // const blob = new Blob([data], {
                    //     type: xhr.getResponseHeader("Content-Type")
                    // });
                    const contentType = xhr.getResponseHeader("Content-Type") || "image/png";

                    const blob = new Blob([data], {
                        type: contentType
                    });
                    console.log(data);
                    console.log(xhr.getResponseHeader("Content-Type"));

                    const downloadUrl = window.URL.createObjectURL(blob);

                    const link = document.createElement("a");
                    link.href = downloadUrl;
                    link.download = filename;

                    document.body.appendChild(link);
                    link.click();

                    document.body.removeChild(link);

                    window.URL.revokeObjectURL(downloadUrl);
                },

                error: function (err) {
                    console.error("Download failed", err);
                }

            });

        },
        onDelete: async function (oEvent) {

            const oRow = oEvent.getSource().getBindingContext().getObject();

            const objectId = oRow.object.properties["cmis:objectId"].value;

            const oModel = this.getOwnerComponent().getModel();

            try {
                sap.m.MessageBox.confirm("Delete this document?", {
                    actions: [sap.m.MessageBox.Action.YES, sap.m.MessageBox.Action.NO],
                    onClose: async (oAction) => {

                        if (oAction === sap.m.MessageBox.Action.YES) {
                            const oAction = oModel.bindContext("/deleteDocument(...)");

                            oAction.setParameter("objectId", objectId);

                            await oAction.execute();

                            sap.m.MessageToast.show("Document deleted");

                            // reload documents
                            this.loadDocuments();
                            // call delete
                        }

                    }
                });


            } catch (error) {

                console.error(error);
                sap.m.MessageBox.error("Delete failed");

            }

        },
        onCreateFolder: function () {

            if (!this._folderDialog) {

                this._folderInput = new sap.m.Input({
                    placeholder: "Enter folder name"
                });

                this._folderDialog = new sap.m.Dialog({
                    title: "Create Folder",
                    content: [this._folderInput],

                    beginButton: new sap.m.Button({
                        text: "Create",
                        press: async () => {

                            const folderName = this._folderInput.getValue();

                            if (!folderName) {
                                sap.m.MessageToast.show("Enter folder name");
                                return;
                            }

                            try {

                                const oModel = this.getOwnerComponent().getModel();
                                const oAction = oModel.bindContext("/createFolder(...)");

                                oAction.setParameter("parentId", this._currentFolderId);
                                oAction.setParameter("folderName", folderName);

                                await oAction.execute();

                                sap.m.MessageToast.show("Folder created");

                                this.loadDocuments();

                            } catch (error) {

                                console.error(error);
                                sap.m.MessageBox.error("Folder creation failed");

                            }

                            this._folderDialog.close();
                            this._folderInput.setValue("");

                        }
                    }),

                    endButton: new sap.m.Button({
                        text: "Cancel",
                        press: () => {
                            this._folderDialog.close();
                        }
                    })

                });

                this.getView().addDependent(this._folderDialog);
            }

            this._folderDialog.open();
        }

    });
});