// SPDX-License-Identifier: MIT

pragma solidity ^0.8.9;

contract CrowdFunding {
    struct Campaign {
        address owner;
        string title;
        string description;
        uint256 target;
        uint256 deadline;
        uint256 amountCollected;
        string image;
        address[] donators;
        uint256[] donations;
    }

    struct CampaignView {
        address owner;
        string title;
        string description;
        uint256 target;
        uint256 deadline;
        uint256 amountCollected;
        string image;
        uint256 id;
    }

    mapping(uint256 => Campaign) public campaigns;

    uint256 public numberOfCampaigns = 0;

    event CampaignCreated(uint256 indexed id, address indexed owner, string title, uint256 target, uint256 deadline);
    event DonationReceived(uint256 indexed id, address indexed donator, uint256 amount);

    error DeadlineInPast();
    error CampaignNotFound();
    error InvalidTarget();
    error InvalidDonation();

    function createCampaign(address _owner, string memory _title, string memory _description, uint256 _target, uint256 _deadline, string memory _image) public returns (uint256) {
        Campaign storage campaign = campaigns[numberOfCampaigns];

        if(_deadline <= block.timestamp) {
            revert DeadlineInPast();
        }

        if(_target == 0) {
            revert InvalidTarget();
        }

        campaign.owner = _owner;
        campaign.title = _title;
        campaign.description = _description;
        campaign.target = _target;
        campaign.deadline = _deadline;
        campaign.amountCollected = 0;
        campaign.image = _image;

        emit CampaignCreated(numberOfCampaigns, _owner, _title, _target, _deadline);

        numberOfCampaigns++;

        return numberOfCampaigns - 1;
    }

    function donateToCampaign(uint256 _id) public payable {
        if(msg.value == 0) {
            revert InvalidDonation();
        }

        Campaign storage campaign = campaigns[_id];

        // Checks-Effects-Interactions Pattern
        campaign.donators.push(msg.sender);
        campaign.donations.push(msg.value);
        campaign.amountCollected = campaign.amountCollected + msg.value;

        emit DonationReceived(_id, msg.sender, msg.value);

        (bool sent,) = payable(campaign.owner).call{value: msg.value}("");
        require(sent, "Failed to send Ether");
    }

    function getDonators(uint256 _id) view public returns (address[] memory, uint256[] memory) {
        return (campaigns[_id].donators, campaigns[_id].donations);
    }

    function getCampaigns() public view returns (CampaignView[] memory) {
        CampaignView[] memory allCampaigns = new CampaignView[](numberOfCampaigns);

        for(uint i = 0; i < numberOfCampaigns; i++) {
            Campaign storage item = campaigns[i];
            
            allCampaigns[i] = CampaignView({
                owner: item.owner,
                title: item.title,
                description: item.description,
                target: item.target,
                deadline: item.deadline,
                amountCollected: item.amountCollected,
                image: item.image,
                id: i
            });
        }

        return allCampaigns;
    }
}
