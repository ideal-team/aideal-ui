# AiDeal UI · 106 个组件的实现索引

每行对应第一版清单中的一个组件入口。按课次进入原理、实现和实验。复合成员另列，不重复计数。第二版采用教学 API，保留同名入口不代表所有参数与第一版完全兼容。

| 组件 | 讲解与实验 | 实现文件 | 复合成员 |
|---|---|---|---|
| `Affix` | [048](column/048.md) | [scrollTarget.tsx](packages/ui/src/scrollTarget.tsx) | — |
| `Alert` | [050](column/050.md) | [Feedback.tsx](packages/ui/src/Feedback.tsx) | — |
| `Anchor` | [048](column/048.md) | [scrollTarget.tsx](packages/ui/src/scrollTarget.tsx) | — |
| `App` | [051](column/051.md) | [App.tsx](packages/ui/src/App.tsx) | `App.useApp` |
| `Attachments` | [112](column/112.md) | [Attachments.tsx](packages/ui/src/Attachments.tsx) | — |
| `AutoComplete` | [045](column/045.md) | [AutoComplete.tsx](packages/ui/src/AutoComplete.tsx) | — |
| `Avatar` | [049](column/049.md) | [OrderDetails.tsx](packages/ui/src/OrderDetails.tsx) | — |
| `BackTop` | [048](column/048.md) | [scrollTarget.tsx](packages/ui/src/scrollTarget.tsx) | — |
| `Badge` | [049](column/049.md) | [OrderDetails.tsx](packages/ui/src/OrderDetails.tsx) | — |
| `BorderBeam` | [085](column/085.md) | [BorderBeam.tsx](packages/ui/src/BorderBeam.tsx) | — |
| `Breadcrumb` | [047](column/047.md) | [Navigation.tsx](packages/ui/src/Navigation.tsx) | — |
| `Bubble` | [110](column/110.md) | [Bubble.tsx](packages/ui/src/Bubble.tsx) | — |
| `Button` | [001](column/001.md)、[005](column/005.md)、[018](column/018.md)、[034](column/034.md)、[035](column/035.md) | [Button.tsx](packages/ui/src/Button.tsx) | — |
| `Calendar` | [072](column/072.md)、[073](column/073.md) | [MonthPanel.tsx](packages/ui/src/MonthPanel.tsx) | — |
| `Card` | [049](column/049.md) | [DetailBlocks.tsx](packages/ui/src/DetailBlocks.tsx) | — |
| `Carousel` | [052](column/052.md) | [Media.tsx](packages/ui/src/Media.tsx) | — |
| `Cascader` | [069](column/069.md) | [Cascader.tsx](packages/ui/src/Cascader.tsx) | — |
| `Checkbox` | [040](column/040.md) | [Choice.tsx](packages/ui/src/Choice.tsx) | `Checkbox.Group` |
| `CheckboxGroup` | [040](column/040.md) | [Choice.tsx](packages/ui/src/Choice.tsx) | — |
| `CodeBlock` | [110](column/110.md) | [CodeBlock.tsx](packages/ui/src/CodeBlock.tsx) | — |
| `Col` | [037](column/037.md) | [LayoutParts.tsx](packages/ui/src/LayoutParts.tsx) | — |
| `Collapse` | [049](column/049.md) | [DetailBlocks.tsx](packages/ui/src/DetailBlocks.tsx) | — |
| `ColorPicker` | [043](column/043.md) | [ColorPicker.tsx](packages/ui/src/ColorPicker.tsx) | — |
| `ConfigProvider` | [018](column/018.md)、[019](column/019.md)、[020](column/020.md) | [config.tsx](packages/ui/src/config.tsx) | — |
| `Container` | [037](column/037.md) | [LayoutParts.tsx](packages/ui/src/LayoutParts.tsx) | — |
| `Conversations` | [114](column/114.md) | [Conversations.tsx](packages/ui/src/Conversations.tsx) | — |
| `DatePicker` | [072](column/072.md) | [Pickers.tsx](packages/ui/src/Pickers.tsx) | `DatePicker.RangePicker` |
| `Descriptions` | [049](column/049.md) | [OrderDetails.tsx](packages/ui/src/OrderDetails.tsx) | — |
| `Divider` | [036](column/036.md) | [Tag.tsx](packages/ui/src/Tag.tsx) | — |
| `Drawer` | [070](column/070.md) | [Modal.tsx](packages/ui/src/Modal.tsx) | — |
| `Dropdown` | [071](column/071.md) | [Overlay.tsx](packages/ui/src/Overlay.tsx) | — |
| `Empty` | [050](column/050.md) | [Feedback.tsx](packages/ui/src/Feedback.tsx) | — |
| `ErrorBoundary` | [050](column/050.md) | [Feedback.tsx](packages/ui/src/Feedback.tsx) | — |
| `Flex` | [037](column/037.md) | [Layout.tsx](packages/ui/src/Layout.tsx) | — |
| `FloatButton` | [048](column/048.md) | [FloatButton.tsx](packages/ui/src/FloatButton.tsx) | `FloatButton.BackTop` |
| `Form` | [054](column/054.md)、[055](column/055.md)、[056](column/056.md)、[057](column/057.md)、[058](column/058.md) | [Form.tsx](packages/ui/src/Form.tsx) | `Form.Item`、`Form.List`、`Form.useForm` |
| `FormItem` | [057](column/057.md) | [FormItem.tsx](packages/ui/src/FormItem.tsx) | — |
| `FormList` | [058](column/058.md) | [FormList.tsx](packages/ui/src/FormList.tsx) | — |
| `Grid` | [037](column/037.md) | [Layout.tsx](packages/ui/src/Layout.tsx) | `Grid.Row`、`Grid.Col` |
| `Icon` | [036](column/036.md) | [Typography.tsx](packages/ui/src/Typography.tsx) | — |
| `Image` | [052](column/052.md) | [Media.tsx](packages/ui/src/Media.tsx) | — |
| `InfiniteScroll` | [076](column/076.md) | [AttachmentList.tsx](packages/ui/src/AttachmentList.tsx) | — |
| `Input` | [038](column/038.md) | [Input.tsx](packages/ui/src/Input.tsx) | `Input.TextArea` |
| `InputNumber` | [039](column/039.md) | [InputNumber.tsx](packages/ui/src/InputNumber.tsx) | — |
| `InputOTP` | [043](column/043.md) | [textualFields.tsx](packages/ui/src/textualFields.tsx) | — |
| `Layout` | [037](column/037.md) | [LayoutParts.tsx](packages/ui/src/LayoutParts.tsx) | `Layout.Header`、`Layout.Sider`、`Layout.Content`、`Layout.Footer` |
| `Link` | [036](column/036.md) | [Typography.tsx](packages/ui/src/Typography.tsx) | — |
| `List` | [049](column/049.md) | [DetailBlocks.tsx](packages/ui/src/DetailBlocks.tsx) | — |
| `Listy` | [076](column/076.md) | [AttachmentList.tsx](packages/ui/src/AttachmentList.tsx) | — |
| `Markdown` | [110](column/110.md) | [Markdown.tsx](packages/ui/src/Markdown.tsx) | — |
| `Masonry` | [077](column/077.md) | [Masonry.tsx](packages/ui/src/Masonry.tsx) | — |
| `Mentions` | [043](column/043.md) | [textualFields.tsx](packages/ui/src/textualFields.tsx) | — |
| `Menu` | [047](column/047.md) | [Navigation.tsx](packages/ui/src/Navigation.tsx) | — |
| `Message` | [051](column/051.md) | [Notification.tsx](packages/ui/src/Notification.tsx) | — |
| `Modal` | [070](column/070.md) | [Modal.tsx](packages/ui/src/Modal.tsx) | — |
| `NativeSelect` | [044](column/044.md) | [NativeSelect.tsx](packages/ui/src/NativeSelect.tsx) | — |
| `Notification` | [051](column/051.md) | [Notification.tsx](packages/ui/src/Notification.tsx) | — |
| `Pagination` | [060](column/060.md) | [Pagination.tsx](packages/ui/src/Pagination.tsx) | — |
| `Popconfirm` | [071](column/071.md) | [ConfirmAction.tsx](packages/ui/src/ConfirmAction.tsx) | — |
| `Popover` | [071](column/071.md) | [Overlay.tsx](packages/ui/src/Overlay.tsx) | — |
| `Portal` | [027](column/027.md) | [Portal.tsx](packages/ui/src/Portal.tsx) | — |
| `Progress` | [050](column/050.md) | [RequestStatus.tsx](packages/ui/src/RequestStatus.tsx) | — |
| `Prompts` | [113](column/113.md) | [Suggestion.tsx](packages/ui/src/Suggestion.tsx) | — |
| `QRCode` | [052](column/052.md) | [Media.tsx](packages/ui/src/Media.tsx) | — |
| `Radio` | [040](column/040.md) | [Choice.tsx](packages/ui/src/Choice.tsx) | `Radio.Group` |
| `RadioGroup` | [040](column/040.md) | [Choice.tsx](packages/ui/src/Choice.tsx) | — |
| `RangePicker` | [072](column/072.md) | [Pickers.tsx](packages/ui/src/Pickers.tsx) | — |
| `Rate` | [042](column/042.md) | [Slider.tsx](packages/ui/src/Slider.tsx) | — |
| `ResizeObserver` | [026](column/026.md) | [WidthObserver.tsx](packages/ui/src/WidthObserver.tsx) | — |
| `Result` | [050](column/050.md) | [RequestStatus.tsx](packages/ui/src/RequestStatus.tsx) | — |
| `Row` | [037](column/037.md) | [LayoutParts.tsx](packages/ui/src/LayoutParts.tsx) | — |
| `Segmented` | [046](column/046.md) | [Tabs.tsx](packages/ui/src/Tabs.tsx) | — |
| `Select` | [068](column/068.md)、[069](column/069.md) | [Select.tsx](packages/ui/src/Select.tsx) | — |
| `Sender` | [111](column/111.md) | [Sender.tsx](packages/ui/src/Sender.tsx) | — |
| `Skeleton` | [050](column/050.md) | [RequestStatus.tsx](packages/ui/src/RequestStatus.tsx) | — |
| `Slider` | [042](column/042.md) | [Slider.tsx](packages/ui/src/Slider.tsx) | — |
| `Sources` | [118](column/118.md) | [SourceList.tsx](packages/ui/src/SourceList.tsx) | — |
| `Space` | [037](column/037.md) | [Layout.tsx](packages/ui/src/Layout.tsx) | — |
| `Spin` | [050](column/050.md) | [Feedback.tsx](packages/ui/src/Feedback.tsx) | — |
| `Splitter` | [077](column/077.md) | [Masonry.tsx](packages/ui/src/Masonry.tsx) | — |
| `Statistic` | [049](column/049.md) | [DetailBlocks.tsx](packages/ui/src/DetailBlocks.tsx) | — |
| `Steps` | [047](column/047.md) | [Navigation.tsx](packages/ui/src/Navigation.tsx) | — |
| `StreamingText` | [116](column/116.md) | [StreamingText.tsx](packages/ui/src/StreamingText.tsx) | — |
| `Suggestion` | [113](column/113.md) | [Suggestion.tsx](packages/ui/src/Suggestion.tsx) | — |
| `Switch` | [041](column/041.md) | [Switch.tsx](packages/ui/src/Switch.tsx) | — |
| `Table` | [059](column/059.md)、[060](column/060.md)、[061](column/061.md)、[062](column/062.md) | [Table.tsx](packages/ui/src/Table.tsx) | — |
| `Tabs` | [046](column/046.md) | [Tabs.tsx](packages/ui/src/Tabs.tsx) | — |
| `Tag` | [036](column/036.md) | [Tag.tsx](packages/ui/src/Tag.tsx) | — |
| `TextArea` | [038](column/038.md) | [Input.tsx](packages/ui/src/Input.tsx) | — |
| `ThoughtChain` | [118](column/118.md) | [ThoughtChain.tsx](packages/ui/src/ThoughtChain.tsx) | — |
| `Timeline` | [049](column/049.md) | [OrderDetails.tsx](packages/ui/src/OrderDetails.tsx) | — |
| `TimePicker` | [072](column/072.md) | [Pickers.tsx](packages/ui/src/Pickers.tsx) | — |
| `Tooltip` | [071](column/071.md) | [Overlay.tsx](packages/ui/src/Overlay.tsx) | — |
| `Tour` | [078](column/078.md) | [Tour.tsx](packages/ui/src/Tour.tsx) | — |
| `Transfer` | [069](column/069.md) | [Cascader.tsx](packages/ui/src/Cascader.tsx) | — |
| `Transition` | [031](column/031.md) | [Transition.tsx](packages/ui/src/Transition.tsx) | — |
| `Tree` | [066](column/066.md) | [Tree.tsx](packages/ui/src/Tree.tsx) | — |
| `TreeSelect` | [069](column/069.md) | [Cascader.tsx](packages/ui/src/Cascader.tsx) | — |
| `Trigger` | [071](column/071.md) | [ConfirmAction.tsx](packages/ui/src/ConfirmAction.tsx) | — |
| `Typography` | [036](column/036.md) | [Typography.tsx](packages/ui/src/Typography.tsx) | `Typography.Title`、`Typography.Text`、`Typography.Paragraph`、`Typography.Link` |
| `Upload` | [074](column/074.md)、[075](column/075.md) | [Upload.tsx](packages/ui/src/Upload.tsx) | — |
| `VirtualList` | [063](column/063.md)、[064](column/064.md) | [VirtualList.tsx](packages/ui/src/VirtualList.tsx) | — |
| `VirtualTable` | [065](column/065.md) | [VirtualTable.tsx](packages/ui/src/VirtualTable.tsx) | — |
| `VirtualTree` | [066](column/066.md)、[067](column/067.md) | [WindowedTree.tsx](packages/ui/src/WindowedTree.tsx) | — |
| `Watermark` | [052](column/052.md) | [Watermark.tsx](packages/ui/src/Watermark.tsx) | — |
| `XScroll` | [062](column/062.md) | [XScroll.tsx](packages/ui/src/XScroll.tsx) | — |

## 第二版其他公开示例

以下导出也参加全量类型索引，部分是教学专用封装。

- [ActionBar · 第 032 课](column/032.md)　[ActionBar.tsx](packages/ui/src/ActionBar.tsx)
- [ActionLabel · 第 091 课](column/091.md)　[ActionLabel.tsx](packages/ui/src/ActionLabel.tsx)
- [AssistantPanel · 第 120 课](column/120.md)　[AssistantPanel.tsx](packages/ui/src/AssistantPanel.tsx)
- [CalendarRange · 第 072 课](column/072.md)　[calendarDate.tsx](packages/ui/src/calendarDate.tsx)
- [ColorField · 第 043 课](column/043.md)　[textualFields.tsx](packages/ui/src/textualFields.tsx)
- [FocusField · 第 024 课](column/024.md)　[FocusField.tsx](packages/ui/src/FocusField.tsx)
- [LayerPortal · 第 027 课](column/027.md)　[LayerPortal.ts](packages/ui/src/LayerPortal.ts)
- [OrgTreeView · 第 066 课](column/066.md)　[Tree.tsx](packages/ui/src/Tree.tsx)
- [RadioControl · 第 040 课](column/040.md)　[ChoiceGroup.tsx](packages/ui/src/ChoiceGroup.tsx)
- [RefundDetails · 第 049 课](column/049.md)　[OrderDetails.tsx](packages/ui/src/OrderDetails.tsx)
- [RemovableTag · 第 036 课](column/036.md)　[Typography.tsx](packages/ui/src/Typography.tsx)
- [SourceProgress · 第 118 课](column/118.md)　[Sources.tsx](packages/ui/src/Sources.tsx)
- [StoreFields · 第 045 课](column/045.md)　[AutoComplete.tsx](packages/ui/src/AutoComplete.tsx)
- [TreeWindow · 第 067 课](column/067.md)　[VirtualTree.tsx](packages/ui/src/VirtualTree.tsx)
